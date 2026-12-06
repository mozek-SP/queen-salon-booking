import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import type { BookingWithCustomer } from '@/lib/types'
import { isGoogleConfigured } from '@/lib/google/auth'
import { deleteCalendarEvent, upsertCalendarEvent } from '@/lib/google/calendar'
import { appendBookingRow, findBookingRow, updateBookingRow } from '@/lib/google/sheets'

export const MAX_SYNC_ATTEMPTS = 10

export async function loadBooking(bookingId: string): Promise<BookingWithCustomer | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('bookings')
    .select('*, customer:customers(*)')
    .eq('id', bookingId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as BookingWithCustomer | null
}

/**
 * One-way sync: Supabase → Google Calendar + Google Sheets.
 * Never throws — failures are recorded on the booking row for later retry.
 */
export async function syncBookingToGoogle(bookingId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = createAdminClient()
  let booking: BookingWithCustomer | null = null
  try {
    booking = await loadBooking(bookingId)
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
  if (!booking) return { ok: false, error: 'Booking not found' }

  const errors: string[] = []
  const patch: Record<string, unknown> = {}

  if (!isGoogleConfigured()) {
    errors.push('Google service account is not configured')
  } else {
    // ---- Calendar ----
    try {
      if (booking.booking_status === 'cancelled') {
        if (booking.google_calendar_event_id) {
          await deleteCalendarEvent(booking.google_calendar_event_id)
          patch.google_calendar_event_id = null
        }
      } else {
        const eventId = await upsertCalendarEvent(booking)
        if (eventId !== booking.google_calendar_event_id) patch.google_calendar_event_id = eventId
      }
    } catch (e) {
      errors.push(`Calendar: ${(e as Error).message}`)
    }

    // ---- Sheets ----
    try {
      if (booking.google_sheet_row_index) {
        try {
          await updateBookingRow(booking, booking.google_sheet_row_index)
        } catch (e) {
          if (!(e as Error).message.startsWith('ROW_MISMATCH')) throw e
          // Staff re-sorted the sheet — locate the row by booking code.
          const row = await findBookingRow(booking.booking_code)
          if (row) {
            await updateBookingRow(booking, row)
            patch.google_sheet_row_index = row
          } else {
            patch.google_sheet_row_index = await appendBookingRow(booking)
          }
        }
      } else {
        const existing = await findBookingRow(booking.booking_code)
        if (existing) {
          await updateBookingRow(booking, existing)
          patch.google_sheet_row_index = existing
        } else {
          patch.google_sheet_row_index = await appendBookingRow(booking)
        }
      }
    } catch (e) {
      errors.push(`Sheets: ${(e as Error).message}`)
    }
  }

  const ok = errors.length === 0
  patch.sync_status = ok ? 'synced' : 'failed'
  patch.sync_error = ok ? null : errors.join(' | ').slice(0, 1000)
  patch.sync_attempts = booking.sync_attempts + 1
  if (ok) patch.last_synced_at = new Date().toISOString()

  const { error } = await supabase.from('bookings').update(patch).eq('id', bookingId)
  if (error) console.error('[sync] failed to persist sync result', error)
  if (!ok) console.warn(`[sync] ${booking.booking_code} failed:`, patch.sync_error)

  return ok ? { ok } : { ok, error: String(patch.sync_error) }
}

/** Mark a booking as needing re-sync (e.g. after a status change). */
export async function markSyncPending(bookingId: string) {
  const supabase = createAdminClient()
  await supabase.from('bookings').update({ sync_status: 'pending', sync_attempts: 0 }).eq('id', bookingId)
}

/** Retry all pending/failed syncs (used by cron + admin button). */
export async function retryPendingSyncs(limit = 25) {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('bookings')
    .select('id')
    .in('sync_status', ['pending', 'failed'])
    .lt('sync_attempts', MAX_SYNC_ATTEMPTS)
    .order('created_at', { ascending: true })
    .limit(limit)
  if (error) throw new Error(error.message)

  const results = []
  for (const row of data ?? []) {
    results.push({ id: row.id, ...(await syncBookingToGoogle(row.id)) })
  }
  return results
}
