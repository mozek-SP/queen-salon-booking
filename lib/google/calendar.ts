import 'server-only'
import { google } from 'googleapis'
import { getGoogleAuth, withTimeout } from './auth'
import type { BookingWithCustomer } from '@/lib/types'
import { SOURCE_LABEL, BOOKING_STATUS_LABEL, PAYMENT_STATUS_LABEL } from '@/lib/types'
import { formatThb } from '@/lib/time'

function calendarId(): string {
  const id = process.env.GOOGLE_CALENDAR_ID
  if (!id) throw new Error('GOOGLE_CALENDAR_ID is not set')
  return id
}

function eventBody(b: BookingWithCustomer) {
  const services = b.services_json.map((s) => s.name_th).join(', ')
  const title = `[${SOURCE_LABEL[b.source_channel].toUpperCase()}] ${b.customer.name} - ${services} (${formatThb(Number(b.total_price_thb))})`
  const description = [
    `Booking Code: ${b.booking_code}`,
    `ลูกค้า: ${b.customer.name}`,
    `โทร: ${b.customer.phone}`,
    `ช่องทาง: ${SOURCE_LABEL[b.source_channel]}`,
    '',
    'บริการ:',
    ...b.services_json.map((s) => `• ${s.name_th} (${s.duration_mins} นาที) — ${formatThb(Number(s.price_thb))}`),
    '',
    `ยอดรวม: ${formatThb(Number(b.total_price_thb))} — ${PAYMENT_STATUS_LABEL[b.payment_status]}`,
    `สถานะ: ${BOOKING_STATUS_LABEL[b.booking_status]}`,
    b.notes ? `หมายเหตุ: ${b.notes}` : '',
  ]
    .filter((l) => l !== null)
    .join('\n')

  return {
    summary: title,
    description,
    start: { dateTime: b.start_time, timeZone: 'Asia/Bangkok' },
    end: { dateTime: b.end_time, timeZone: 'Asia/Bangkok' },
    colorId: b.booking_status === 'completed' ? '10' : b.booking_status === 'no_show' ? '11' : undefined,
    extendedProperties: { private: { bookingId: b.id, bookingCode: b.booking_code } },
  }
}

/** Create or update the calendar event. Returns the event id. */
export async function upsertCalendarEvent(b: BookingWithCustomer): Promise<string> {
  const calendar = google.calendar({ version: 'v3', auth: getGoogleAuth() })
  const requestBody = eventBody(b)

  if (b.google_calendar_event_id) {
    try {
      const res = await withTimeout(
        calendar.events.patch({ calendarId: calendarId(), eventId: b.google_calendar_event_id, requestBody }),
        10000,
        'Calendar patch',
      )
      return res.data.id ?? b.google_calendar_event_id
    } catch (err) {
      const code = (err as { code?: number }).code
      if (code !== 404 && code !== 410) throw err
      // Event was deleted manually — fall through and recreate.
    }
  }

  const res = await withTimeout(
    calendar.events.insert({ calendarId: calendarId(), requestBody }),
    10000,
    'Calendar insert',
  )
  if (!res.data.id) throw new Error('Calendar insert returned no event id')
  return res.data.id
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  const calendar = google.calendar({ version: 'v3', auth: getGoogleAuth() })
  try {
    await withTimeout(calendar.events.delete({ calendarId: calendarId(), eventId }), 10000, 'Calendar delete')
  } catch (err) {
    const code = (err as { code?: number }).code
    if (code !== 404 && code !== 410) throw err
  }
}
