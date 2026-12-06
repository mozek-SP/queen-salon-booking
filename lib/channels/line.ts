import 'server-only'
import crypto from 'node:crypto'
import type { ChannelAdapter, SendResult } from './types'
import type { BookingWithCustomer } from '@/lib/types'
import { BOOKING_STATUS_LABEL, SOURCE_LABEL } from '@/lib/types'
import { formatDuration, formatThaiDate, formatThb, toLocalTimeStr } from '@/lib/time'

const LINE_API = 'https://api.line.me/v2/bot'
const GOLD = '#A8874D'
const INK = '#1F1A17'
const MUTED = '#8A8079'

type LineMessage = Record<string, unknown>

function token() {
  return process.env.LINE_CHANNEL_ACCESS_TOKEN
}

export function verifyLineSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.LINE_CHANNEL_SECRET
  if (!secret || !signature) return false
  const digest = crypto.createHmac('sha256', secret).update(rawBody).digest('base64')
  const a = Buffer.from(digest)
  const b = Buffer.from(signature)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

async function callLine(path: string, body: unknown): Promise<SendResult> {
  const t = token()
  if (!t) return { ok: false, skipped: true, error: 'LINE_CHANNEL_ACCESS_TOKEN not set' }
  try {
    const res = await fetch(`${LINE_API}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return { ok: false, error: `LINE ${res.status}: ${await res.text()}` }
    return { ok: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

export function linePush(to: string, messages: LineMessage[]) {
  return callLine('/message/push', { to, messages })
}

export function lineReply(replyToken: string, messages: LineMessage[]) {
  return callLine('/message/reply', { replyToken, messages })
}

function row(label: string, value: string, bold = false): LineMessage {
  return {
    type: 'box',
    layout: 'baseline',
    spacing: 'sm',
    contents: [
      { type: 'text', text: label, size: 'sm', color: MUTED, flex: 3 },
      { type: 'text', text: value, size: 'sm', color: INK, flex: 6, wrap: true, weight: bold ? 'bold' : 'regular' },
    ],
  }
}

function bookingFlex(b: BookingWithCustomer, heading: string, subheading: string): LineMessage {
  const start = new Date(b.start_time)
  const end = new Date(b.end_time)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ''
  return {
    type: 'flex',
    altText: `${heading} ${b.booking_code}`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FBF8F3',
        contents: [
          { type: 'text', text: 'THE QUEEN SALON & SPA', size: 'xs', color: GOLD, weight: 'bold' },
          { type: 'text', text: heading, size: 'lg', color: INK, weight: 'bold', margin: 'sm' },
          { type: 'text', text: subheading, size: 'xs', color: MUTED, wrap: true },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          row('รหัสจอง', b.booking_code, true),
          row('วันที่', formatThaiDate(start)),
          row('เวลา', `${toLocalTimeStr(start, 'Asia/Bangkok')} - ${toLocalTimeStr(end, 'Asia/Bangkok')} น.`),
          row('บริการ', b.services_json.map((s) => s.name_th).join('\n')),
          row('ระยะเวลา', formatDuration(b.total_duration_mins)),
          { type: 'separator', margin: 'md' },
          row('ยอดรวม', formatThb(Number(b.total_price_thb)), true),
          {
            type: 'text',
            text: 'ชำระเงินที่หน้าร้านตามยอดที่จอง (Pay at Store)',
            size: 'xs',
            color: GOLD,
            wrap: true,
            margin: 'md',
          },
        ],
      },
      ...(appUrl
        ? {
            footer: {
              type: 'box',
              layout: 'vertical',
              contents: [
                {
                  type: 'button',
                  style: 'primary',
                  color: INK,
                  height: 'sm',
                  action: { type: 'uri', label: 'ดูรายละเอียดการจอง', uri: `${appUrl}/booking/${b.booking_code}` },
                },
              ],
            },
          }
        : {}),
    },
  }
}

export const lineAdapter: ChannelAdapter = {
  channel: 'line',
  isConfigured: () => Boolean(token()),
  async sendBookingConfirmation(b) {
    if (!b.customer.line_user_id) return { ok: false, skipped: true, error: 'Customer has no LINE userId' }
    return linePush(b.customer.line_user_id, [
      bookingFlex(b, 'ยืนยันการจองสำเร็จ', 'ขอบคุณที่ไว้วางใจ The Queen Salon and Spa เราพร้อมดูแลคุณค่ะ'),
    ])
  },
  async sendStatusUpdate(b) {
    if (!b.customer.line_user_id) return { ok: false, skipped: true, error: 'Customer has no LINE userId' }
    return linePush(b.customer.line_user_id, [
      bookingFlex(b, `สถานะการจอง: ${BOOKING_STATUS_LABEL[b.booking_status]}`, 'มีการอัปเดตการจองของคุณ'),
    ])
  },
}

/** Instant alert to shop admins (LINE users/groups listed in LINE_ADMIN_TARGET_IDS). */
export async function notifyAdminsViaLine(b: BookingWithCustomer, title = '🔔 การจองใหม่'): Promise<SendResult[]> {
  const targets = (process.env.LINE_ADMIN_TARGET_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (!targets.length) return [{ ok: false, skipped: true, error: 'LINE_ADMIN_TARGET_IDS not set' }]

  const start = new Date(b.start_time)
  const text = [
    `${title} ${b.booking_code}`,
    `ช่องทาง: ${SOURCE_LABEL[b.source_channel]}`,
    `ลูกค้า: ${b.customer.name} (${b.customer.phone})`,
    `วันที่: ${formatThaiDate(start)} ${toLocalTimeStr(start, 'Asia/Bangkok')} น.`,
    `บริการ: ${b.services_json.map((s) => s.name_th).join(', ')}`,
    `ยอดรวม: ${formatThb(Number(b.total_price_thb))} (ชำระหน้าร้าน)`,
    b.notes ? `หมายเหตุ: ${b.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  return Promise.all(targets.map((to) => linePush(to, [{ type: 'text', text }])))
}
