import { NextResponse, type NextRequest } from 'next/server'
import { lineReply, verifyLineSignature } from '@/lib/channels/line'

export const dynamic = 'force-dynamic'

interface LineEvent {
  type: string
  replyToken?: string
  source?: { type: string; userId?: string; groupId?: string }
  message?: { type: string; text?: string }
}

function bookingUrl() {
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID
  if (liffId) return `https://liff.line.me/${liffId}`
  return `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/book?source=line`
}

function bookingPrompt(text: string) {
  return {
    type: 'template',
    altText: 'จองคิว The Queen Salon and Spa',
    template: {
      type: 'buttons',
      title: 'The Queen Salon & Spa',
      text: text.slice(0, 60),
      actions: [{ type: 'uri', label: 'จองคิวออนไลน์', uri: bookingUrl() }],
    },
  }
}

const BOOKING_KEYWORDS = ['จอง', 'booking', 'book', 'คิว', 'นัด']

export async function POST(req: NextRequest) {
  const raw = await req.text()
  if (!verifyLineSignature(raw, req.headers.get('x-line-signature'))) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  const { events = [] } = JSON.parse(raw) as { events: LineEvent[] }

  await Promise.all(
    events.map(async (ev) => {
      if (!ev.replyToken) return
      if (ev.type === 'follow') {
        await lineReply(ev.replyToken, [
          { type: 'text', text: 'ยินดีต้อนรับสู่ The Queen Salon and Spa ✨\nจองคิวออนไลน์ได้ตลอด 24 ชม. ชำระเงินที่หน้าร้านค่ะ' },
          bookingPrompt('เลือกบริการและเวลาที่สะดวกได้เลยค่ะ'),
        ])
        return
      }
      if (ev.type === 'message' && ev.message?.type === 'text') {
        const text = ev.message.text?.toLowerCase() ?? ''
        if (text === 'myid' && ev.source) {
          // Helper for admins to discover their userId/groupId for LINE_ADMIN_TARGET_IDS
          await lineReply(ev.replyToken, [
            { type: 'text', text: `userId: ${ev.source.userId ?? '-'}\ngroupId: ${ev.source.groupId ?? '-'}` },
          ])
          return
        }
        if (BOOKING_KEYWORDS.some((k) => text.includes(k))) {
          await lineReply(ev.replyToken, [bookingPrompt('กดปุ่มด้านล่างเพื่อจองคิวได้เลยค่ะ')])
        }
      }
    }),
  )

  return NextResponse.json({ ok: true })
}
