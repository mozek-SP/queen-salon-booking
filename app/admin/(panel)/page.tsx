import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { createSupabaseServer } from '@/lib/supabase/server'
import type { BookingWithCustomer } from '@/lib/types'
import { addDays, formatThaiDate, formatThb, toLocalDateStr, zonedToUtc } from '@/lib/time'
import { BookingTable } from '@/components/admin/BookingTable'
import { RetrySyncButton } from '@/components/admin/RetrySyncButton'
import { AdminDatePicker } from '@/components/admin/AdminDatePicker'

export const dynamic = 'force-dynamic'
const TZ = 'Asia/Bangkok'

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const sp = await searchParams
  const today = toLocalDateStr(new Date(), TZ)
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today
  const from = zonedToUtc(date, '00:00', TZ).toISOString()
  const to = zonedToUtc(addDays(date, 1), '00:00', TZ).toISOString()

  const supabase = await createSupabaseServer()
  const [{ data: bookings, error }, { count: syncIssues }] = await Promise.all([
    supabase
      .from('bookings')
      .select('*, customer:customers(*)')
      .gte('start_time', from)
      .lt('start_time', to)
      .order('start_time'),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).neq('sync_status', 'synced'),
  ])

  const list = (bookings ?? []) as BookingWithCustomer[]
  const active = list.filter((b) => b.booking_status !== 'cancelled')
  const expected = active.reduce((a, b) => a + Number(b.total_price_thb), 0)
  const collected = list.filter((b) => b.payment_status === 'paid').reduce((a, b) => a + Number(b.total_price_thb), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-2xl">การจอง</h1>
        <div className="ml-auto flex items-center gap-2">
          <Link href={`/admin?date=${addDays(date, -1)}`} className="btn-ghost px-2.5 py-2" aria-label="วันก่อนหน้า">
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <AdminDatePicker date={date} />
          <Link href={`/admin?date=${addDays(date, 1)}`} className="btn-ghost px-2.5 py-2" aria-label="วันถัดไป">
            <ChevronRight className="h-4 w-4" />
          </Link>
          {date !== today && (
            <Link href="/admin" className="btn-ghost py-2 text-xs">
              วันนี้
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label={formatThaiDate(zonedToUtc(date, '12:00', TZ))} value={`${active.length} คิว`} />
        <Stat label="ยอดที่คาดว่าจะได้รับ" value={formatThb(expected)} />
        <Stat label="ชำระแล้ว" value={formatThb(collected)} />
        <div className="card flex flex-col justify-between p-4">
          <p className="text-xs text-ink-muted">Google Sync รอดำเนินการ/ล้มเหลว</p>
          <div className="mt-1 flex items-center justify-between">
            <span className={syncIssues ? 'text-xl font-medium text-amber-600' : 'text-xl font-medium'}>{syncIssues ?? 0}</span>
            {!!syncIssues && <RetrySyncButton />}
          </div>
        </div>
      </div>

      {error ? (
        <p className="card p-6 text-sm text-red-700">{error.message}</p>
      ) : (
        <BookingTable bookings={list} />
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-1 text-xl font-medium">{value}</p>
    </div>
  )
}
