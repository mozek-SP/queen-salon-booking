import { NextResponse, after, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { SOURCE_CHANNELS } from '@/lib/types'
import { loadBooking, syncBookingToGoogle } from '@/lib/sync'
import { notifyShopAdmins, sendCustomerConfirmation } from '@/lib/channels'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const bodySchema = z.object({
  customerName: z.string().trim().min(1, 'กรุณากรอกชื่อ').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\- ]{8,15}$/, 'เบอร์โทรไม่ถูกต้อง'),
  serviceIds: z.array(z.string().uuid()).min(1, 'กรุณาเลือกบริการ').max(10),
  startTime: z.string().datetime({ offset: true }),
  source: z.enum(SOURCE_CHANNELS).default('web'),
  lineUserId: z.string().regex(/^U[0-9a-f]{32}$/).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
})

const ERROR_MESSAGES: Record<string, { status: number; message: string }> = {
  SLOT_UNAVAILABLE: { status: 409, message: 'ขออภัย ช่วงเวลานี้เพิ่งถูกจองไปแล้ว กรุณาเลือกเวลาอื่น' },
  OUTSIDE_HOURS: { status: 422, message: 'เวลาที่เลือกอยู่นอกเวลาทำการ' },
  SHOP_CLOSED: { status: 422, message: 'ร้านปิดทำการในวันที่เลือก' },
  TOO_SOON: { status: 422, message: 'กรุณาจองล่วงหน้าอย่างน้อยตามเวลาที่ร้านกำหนด' },
  TOO_FAR: { status: 422, message: 'วันที่เลือกไกลเกินกว่าที่เปิดให้จอง' },
  INVALID_SERVICES: { status: 422, message: 'บริการบางรายการไม่พร้อมให้บริการ กรุณาเลือกใหม่' },
  NO_SERVICES: { status: 422, message: 'กรุณาเลือกบริการอย่างน้อย 1 รายการ' },
  INVALID_CUSTOMER: { status: 422, message: 'กรุณากรอกชื่อและเบอร์โทร' },
}

export async function POST(req: NextRequest) {
  let json: unknown
  try {
    json = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 })
  }
  const input = parsed.data

  // 1) Atomic booking in Supabase — the only step that can fail the request.
  const supabase = createAdminClient()
  const { data, error } = await supabase.rpc('create_booking_atomic', {
    p_customer_name: input.customerName,
    p_phone: input.phone.replace(/[\s-]/g, ''),
    p_service_ids: input.serviceIds,
    p_start_time: input.startTime,
    p_source: input.source,
    p_line_user_id: input.lineUserId ?? null,
    p_notes: input.notes ?? null,
  })

  if (error) {
    const key = Object.keys(ERROR_MESSAGES).find((k) => error.message.includes(k))
    if (key) return NextResponse.json({ error: ERROR_MESSAGES[key].message, code: key }, { status: ERROR_MESSAGES[key].status })
    console.error('[bookings] RPC error', error)
    return NextResponse.json({ error: 'ไม่สามารถสร้างการจองได้ กรุณาลองใหม่' }, { status: 500 })
  }

  const booking = data as { id: string; booking_code: string }

  // 2–4) Google sync + messaging run AFTER the response is sent, so the
  // customer gets an instant confirmation even if external APIs are slow.
  after(async () => {
    const sync = await syncBookingToGoogle(booking.id)
    if (!sync.ok) console.warn('[bookings] google sync deferred to retry:', sync.error)

    const full = await loadBooking(booking.id).catch(() => null)
    if (!full) return
    const [customerMsg, adminMsg] = await Promise.all([sendCustomerConfirmation(full), notifyShopAdmins(full)])
    if (!customerMsg.ok && !customerMsg.skipped) console.warn('[bookings] customer message failed', customerMsg.error)
    adminMsg.filter((r) => !r.ok && !r.skipped).forEach((r) => console.warn('[bookings] admin alert failed', r.error))
  })

  return NextResponse.json({ booking: data }, { status: 201 })
}
