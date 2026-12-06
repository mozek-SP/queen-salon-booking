import type { BookingWithCustomer, SourceChannel } from '@/lib/types'

export interface SendResult {
  ok: boolean
  skipped?: boolean
  error?: string
}

/**
 * Every messaging channel implements this interface so the booking pipeline
 * stays channel-agnostic. Phase 1: LINE. Phase 2: WhatsApp, Messenger, Instagram.
 */
export interface ChannelAdapter {
  channel: SourceChannel
  /** True when credentials are present. */
  isConfigured(): boolean
  /** Send booking confirmation to the customer on this channel. */
  sendBookingConfirmation(booking: BookingWithCustomer): Promise<SendResult>
  /** Notify the customer of a status change (cancel / complete etc.). */
  sendStatusUpdate(booking: BookingWithCustomer): Promise<SendResult>
}
