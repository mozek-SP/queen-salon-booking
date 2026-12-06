'use server'

import { after } from 'next/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createSupabaseServer, getAdminUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { BOOKING_STATUSES, PAYMENT_STATUSES } from '@/lib/types'
import { loadBooking, retryPendingSyncs, syncBookingToGoogle } from '@/lib/sync'
import { sendCustomerStatusUpdate } from '@/lib/channels'

async function requireAdmin() {
  const user = await getAdminUser()
  if (!user) throw new Error('Unauthorized')
  return user
}

export async function updateBookingAction(
  bookingId: string,
  patch: { booking_status?: (typeof BOOKING_STATUSES)[number]; payment_status?: (typeof PAYMENT_STATUSES)[number] },
) {
  await requireAdmin()
  const schema = z.object({
    booking_status: z.enum(BOOKING_STATUSES).optional(),
    payment_status: z.enum(PAYMENT_STATUSES).optional(),
  })
  const data = schema.parse(patch)
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('bookings')
    .update({ ...data, sync_status: 'pending', sync_attempts: 0 })
    .eq('id', bookingId)
  if (error) return { ok: false, error: error.message }

  after(async () => {
    await syncBookingToGoogle(bookingId)
    if (data.booking_status === 'cancelled') {
      const full = await loadBooking(bookingId).catch(() => null)
      if (full) await sendCustomerStatusUpdate(full)
    }
  })

  revalidatePath('/admin')
  return { ok: true }
}

export async function resyncBookingAction(bookingId: string) {
  await requireAdmin()
  const res = await syncBookingToGoogle(bookingId)
  revalidatePath('/admin')
  return res
}

export async function retryAllSyncsAction() {
  await requireAdmin()
  const results = await retryPendingSyncs(50)
  revalidatePath('/admin')
  return { processed: results.length, failed: results.filter((r) => !r.ok).length }
}

const settingsSchema = z.object({
  open_time: z.string().regex(/^\d{2}:\d{2}$/),
  close_time: z.string().regex(/^\d{2}:\d{2}$/),
  slot_interval_mins: z.coerce.number().int().min(5).max(240),
  max_concurrent_bookings: z.coerce.number().int().min(1).max(50),
  min_lead_time_mins: z.coerce.number().int().min(0).max(10080),
  max_advance_days: z.coerce.number().int().min(1).max(365),
  closed_weekdays: z.array(z.coerce.number().int().min(0).max(6)),
  closed_dates: z.string(),
})

export async function updateSettingsAction(formData: FormData) {
  await requireAdmin()
  const parsed = settingsSchema.parse({
    open_time: formData.get('open_time'),
    close_time: formData.get('close_time'),
    slot_interval_mins: formData.get('slot_interval_mins'),
    max_concurrent_bookings: formData.get('max_concurrent_bookings'),
    min_lead_time_mins: formData.get('min_lead_time_mins'),
    max_advance_days: formData.get('max_advance_days'),
    closed_weekdays: formData.getAll('closed_weekdays'),
    closed_dates: formData.get('closed_dates') ?? '',
  })
  const dates = parsed.closed_dates
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))

  const supabase = await createSupabaseServer()
  const { error } = await supabase
    .from('shop_settings')
    .update({
      open_time: parsed.open_time,
      close_time: parsed.close_time,
      slot_interval_mins: parsed.slot_interval_mins,
      max_concurrent_bookings: parsed.max_concurrent_bookings,
      min_lead_time_mins: parsed.min_lead_time_mins,
      max_advance_days: parsed.max_advance_days,
      closed_days: [...parsed.closed_weekdays, ...dates],
    })
    .eq('id', 1)
  if (error) throw new Error(error.message)
  revalidatePath('/admin/settings')
}

export async function updateServiceAction(
  serviceId: string,
  patch: { price_thb?: number; duration_mins?: number; is_active?: boolean },
) {
  await requireAdmin()
  const data = z
    .object({
      price_thb: z.number().min(0).optional(),
      duration_mins: z.number().int().min(5).max(720).optional(),
      is_active: z.boolean().optional(),
    })
    .parse(patch)
  const supabase = await createSupabaseServer()
  const { error } = await supabase.from('services').update(data).eq('id', serviceId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin/services')
  return { ok: true }
}

export async function signOutAction() {
  const supabase = await createSupabaseServer()
  await supabase.auth.signOut()
  redirect('/admin/login')
}
