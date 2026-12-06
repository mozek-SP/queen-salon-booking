import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { BrandHeader } from '@/components/BrandHeader'
import { PayAtStoreBadge } from '@/components/booking/PayAtStoreBadge'
import { CloseLiffButton } from '@/components/booking/CloseLiffButton'
import { createAdminClient } from '@/lib/supabase/admin'
import type { BookingWithCustomer } from '@/lib/types'
import { BOOKING_STATUS_LABEL, PAYMENT_STATUS_LABEL } from '@/lib/types'
import { formatDuration, formatThaiDate, formatThb, toLocalTimeStr } from '@/lib/time'

export const dynamic = 'force-dynamic'

function maskPhone(p: string) {
  return p.length > 4 ? `${'•'.repeat(p.length - 4)}${p.slice(-4)}` : p
}

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>
  searchParams: Promise<{ new?: string }>
}) {
  const { code } = await params
  const { new: isNew } = await searchParams
  if (!/^QS-\d{8}-\d{3,}$/.test(code)) notFound()

  const supabase = createAdminClient()
  const { data } = await supabase.from('bookings').select('*, customer:customers(*)').eq('booking_code', code).maybeSingle()
  if (!data) notFound()
  const b = data as BookingWithCustomer
  const start = new Date(b.start_time)
  const end = new Date(b.end_time)

  return (
    <main className="mx-auto max-w-lg px-5 pb-12">
      <BrandHeader compact />

      {isNew && (
        <div className="animate-fade-up mb-6 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-champagne" strokeWidth={1.5} />
          <h1 className="mt-3 font-serif text-3xl">จองสำเร็จแล้ว</h1>
          <p className="mt-1 text-sm text-ink-soft">เราได้รับการจองของคุณเรียบร้อย แล้วพบกันที่ร้านนะคะ</p>
        </div>
      )}

      <div className="card animate-fade-up divide-y divide-champagne-light/50">
        <div className="flex items-center justify-between p-4">
          <div>
            <p className="text-xs text-ink-muted">รหัสการจอง</p>
            <p className="font-mono text-lg font-medium tracking-wider">{b.booking_code}</p>
          </div>
          <span className="rounded-full bg-cream px-3 py-1 text-xs text-ink-soft">{BOOKING_STATUS_LABEL[b.booking_status]}</span>
        </div>
        <div className="p-4">
          <p className="text-xs text-ink-muted">วันและเวลา</p>
          <p className="font-medium">
            {formatThaiDate(start)} · {toLocalTimeStr(start, 'Asia/Bangkok')} – {toLocalTimeStr(end, 'Asia/Bangkok')} น.
          </p>
        </div>
        <div className="p-4">
          <p className="mb-2 text-xs text-ink-muted">บริการ</p>
          <ul className="space-y-1.5">
            {b.services_json.map((s) => (
              <li key={s.id} className="flex justify-between text-sm">
                <span>{s.name_th}</span>
                <span>{formatThb(Number(s.price_thb))}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="p-4">
          <p className="text-xs text-ink-muted">ผู้จอง</p>
          <p className="font-medium">{b.customer.name}</p>
          <p className="text-sm text-ink-soft">{maskPhone(b.customer.phone)}</p>
        </div>
        <div className="flex items-center justify-between p-4">
          <div>
            <p className="text-sm text-ink-soft">ยอดรวม · {formatDuration(b.total_duration_mins)}</p>
            <p className="text-xs text-ink-muted">{PAYMENT_STATUS_LABEL[b.payment_status]}</p>
          </div>
          <span className="font-serif text-2xl">{formatThb(Number(b.total_price_thb))}</span>
        </div>
      </div>

      <div className="mt-4">
        <PayAtStoreBadge />
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-ink-muted">
        หากต้องการเปลี่ยนแปลงหรือยกเลิกการจอง กรุณาติดต่อร้านพร้อมแจ้งรหัสการจอง
      </p>

      <div className="mt-6 flex flex-col gap-3">
        <CloseLiffButton />
        <Link href="/book" className="btn-ghost w-full">
          จองบริการเพิ่ม
        </Link>
      </div>
    </main>
  )
}
