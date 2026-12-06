import 'server-only'
import type { ChannelAdapter, SendResult } from './types'
import type { BookingWithCustomer, SourceChannel } from '@/lib/types'
import { lineAdapter, notifyAdminsViaLine } from './line'
import { instagramAdapter, messengerAdapter, whatsappAdapter } from './meta'

const registry: Partial<Record<SourceChannel, ChannelAdapter>> = {
  line: lineAdapter,
  whatsapp: whatsappAdapter,
  facebook: messengerAdapter,
  instagram: instagramAdapter,
}

/**
 * Pick the best adapter for a customer: the booking's source channel first,
 * then fall back to any channel where we hold an identifier (e.g. a "web"
 * booking made inside LINE still has a line_user_id).
 */
function resolveAdapter(b: BookingWithCustomer): ChannelAdapter | null {
  const primary = registry[b.source_channel]
  if (primary?.isConfigured()) return primary
  if (b.customer.line_user_id && lineAdapter.isConfigured()) return lineAdapter
  return null
}

export async function sendCustomerConfirmation(b: BookingWithCustomer): Promise<SendResult> {
  const adapter = resolveAdapter(b)
  if (!adapter) return { ok: false, skipped: true, error: 'No messaging channel available for customer' }
  return adapter.sendBookingConfirmation(b)
}

export async function sendCustomerStatusUpdate(b: BookingWithCustomer): Promise<SendResult> {
  const adapter = resolveAdapter(b)
  if (!adapter) return { ok: false, skipped: true, error: 'No messaging channel available for customer' }
  return adapter.sendStatusUpdate(b)
}

export async function notifyShopAdmins(b: BookingWithCustomer, title?: string) {
  return notifyAdminsViaLine(b, title)
}
