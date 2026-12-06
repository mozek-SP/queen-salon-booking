import 'server-only'
import type { ChannelAdapter, SendResult } from './types'
import type { SourceChannel } from '@/lib/types'

/**
 * Phase 2 placeholder adapters for Meta Cloud API (WhatsApp / Messenger / Instagram).
 * They are wired into the registry now so the pipeline needs no changes later —
 * just implement the send functions and set the env vars.
 */
function phase2Adapter(channel: SourceChannel): ChannelAdapter {
  const notReady = async (): Promise<SendResult> => ({
    ok: false,
    skipped: true,
    error: `${channel} adapter not implemented yet (Phase 2)`,
  })
  return {
    channel,
    isConfigured: () => false,
    sendBookingConfirmation: notReady,
    sendStatusUpdate: notReady,
  }
}

export const whatsappAdapter = phase2Adapter('whatsapp')
export const messengerAdapter = phase2Adapter('facebook')
export const instagramAdapter = phase2Adapter('instagram')
