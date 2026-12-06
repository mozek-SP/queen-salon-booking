export const SOURCE_CHANNELS = ['line', 'whatsapp', 'facebook', 'instagram', 'web'] as const
export type SourceChannel = (typeof SOURCE_CHANNELS)[number]

export const BOOKING_STATUSES = ['confirmed', 'completed', 'cancelled', 'no_show'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const PAYMENT_STATUSES = ['pending_pay_at_store', 'paid'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export type SyncStatus = 'synced' | 'pending' | 'failed'

export interface Service {
  id: string
  category: string
  name_th: string
  name_en: string
  duration_mins: number
  price_thb: number
  is_active: boolean
  sort_order: number
}

export interface ServiceSnapshot {
  id: string
  category: string
  name_th: string
  name_en: string
  duration_mins: number
  price_thb: number
}

export interface Customer {
  id: string
  name: string
  phone: string
  line_user_id: string | null
  whatsapp_phone: string | null
  meta_psid: string | null
  ig_scoped_id: string | null
  created_at: string
}

export interface Booking {
  id: string
  booking_code: string
  customer_id: string
  source_channel: SourceChannel
  services_json: ServiceSnapshot[]
  total_duration_mins: number
  total_price_thb: number
  start_time: string
  end_time: string
  booking_status: BookingStatus
  payment_status: PaymentStatus
  notes: string | null
  google_calendar_event_id: string | null
  google_sheet_row_index: number | null
  sync_status: SyncStatus
  sync_error: string | null
  sync_attempts: number
  last_synced_at: string | null
  created_at: string
  updated_at: string
}

export interface BookingWithCustomer extends Booking {
  customer: Customer
}

export interface ShopSettings {
  id: number
  open_time: string // "HH:MM:SS"
  close_time: string
  slot_interval_mins: number
  max_concurrent_bookings: number
  closed_days: Array<number | string>
  timezone: string
  min_lead_time_mins: number
  max_advance_days: number
}

export const SOURCE_LABEL: Record<SourceChannel, string> = {
  line: 'LINE',
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  instagram: 'Instagram',
  web: 'Web',
}

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  confirmed: 'ยืนยันแล้ว',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
  no_show: 'ไม่มาตามนัด',
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending_pay_at_store: 'รอชำระที่หน้าร้าน',
  paid: 'ชำระแล้ว',
}

export function parseSource(value: string | null | undefined): SourceChannel {
  const v = (value ?? '').toLowerCase()
  return (SOURCE_CHANNELS as readonly string[]).includes(v) ? (v as SourceChannel) : 'web'
}
