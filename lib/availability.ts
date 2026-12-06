import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import type { ShopSettings } from '@/lib/types'
import { addDays, minutesToTime, timeToMinutes, toLocalDateStr, weekdayOf, zonedToUtc } from '@/lib/time'

export interface Slot {
  time: string // HH:MM local
  start: string // ISO UTC
  available: boolean
}

export interface AvailabilityResult {
  date: string
  closed: boolean
  reason?: string
  slots: Slot[]
}

interface Range {
  start: number // epoch ms
  end: number
}

export async function getShopSettings(): Promise<ShopSettings> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('shop_settings').select('*').eq('id', 1).single()
  if (error || !data) throw new Error(`Cannot load shop settings: ${error?.message}`)
  return data as ShopSettings
}

export function isClosedDay(settings: ShopSettings, dateStr: string): boolean {
  const closed = settings.closed_days ?? []
  return closed.includes(weekdayOf(dateStr)) || closed.includes(dateStr)
}

/** Peak number of overlapping bookings within [start, end). Mirrors the SQL RPC logic. */
function peakConcurrency(ranges: Range[], start: number, end: number): number {
  const points = [start, ...ranges.filter((r) => r.start > start && r.start < end).map((r) => r.start)]
  let peak = 0
  for (const t of points) {
    const c = ranges.filter((r) => r.start <= t && r.end > t).length
    if (c > peak) peak = c
  }
  return peak
}

export async function getAvailability(dateStr: string, durationMins: number): Promise<AvailabilityResult> {
  const supabase = createAdminClient()
  // Fetch settings and the day's bookings in parallel (1 round-trip instead of 2).
  // Use a generous ±14h window around dateStr UTC so any shop timezone is covered.
  const windowStart = new Date(`${dateStr}T00:00:00Z`)
  windowStart.setUTCHours(windowStart.getUTCHours() - 14)
  const windowEnd = new Date(`${dateStr}T23:59:59Z`)
  windowEnd.setUTCHours(windowEnd.getUTCHours() + 14)

  const [{ data: settingsData, error: setErr }, { data, error }] = await Promise.all([
    supabase.from('shop_settings').select('*').eq('id', 1).single(),
    supabase
      .from('bookings')
      .select('start_time,end_time')
      .neq('booking_status', 'cancelled')
      .lt('start_time', windowEnd.toISOString())
      .gt('end_time', windowStart.toISOString()),
  ])

  if (setErr || !settingsData) throw new Error(`Cannot load shop settings: ${setErr?.message}`)
  if (error) throw new Error(error.message)

  const settings = settingsData as ShopSettings
  const tz = settings.timezone
  const now = new Date()
  const today = toLocalDateStr(now, tz)

  if (dateStr < today) return { date: dateStr, closed: true, reason: 'PAST_DATE', slots: [] }
  if (dateStr > addDays(today, settings.max_advance_days))
    return { date: dateStr, closed: true, reason: 'TOO_FAR', slots: [] }
  if (isClosedDay(settings, dateStr)) return { date: dateStr, closed: true, reason: 'SHOP_CLOSED', slots: [] }

  const openMin = timeToMinutes(settings.open_time)
  const closeMin = timeToMinutes(settings.close_time)

  const ranges: Range[] = (data ?? []).map((b) => ({
    start: new Date(b.start_time).getTime(),
    end: new Date(b.end_time).getTime(),
  }))

  const earliest = now.getTime() + settings.min_lead_time_mins * 60000
  const slots: Slot[] = []
  for (let m = openMin; m + durationMins <= closeMin; m += settings.slot_interval_mins) {
    const time = minutesToTime(m)
    const start = zonedToUtc(dateStr, time, tz)
    const s = start.getTime()
    const e = s + durationMins * 60000
    const available = s >= earliest && peakConcurrency(ranges, s, e) < settings.max_concurrent_bookings
    slots.push({ time, start: start.toISOString(), available })
  }

  return { date: dateStr, closed: false, slots }
}
