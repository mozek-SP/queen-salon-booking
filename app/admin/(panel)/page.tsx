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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl">รายการจอง</h1>
          <p className="text-xs text-ink-muted">{formatThaiDate(zonedToUtc(date, '12:00', TZ))}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/admin?date=${addDays(date, -1)}`} className="btn-ghost h-11 w-11 px-0" aria-label="วันก่อนหน้า">
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <AdminDatePicker date={date} />
          <Link href={`/admin?date=${addDays(date, 1)}`} className="btn-ghost h-11 w-11 px-0" aria-label="วันถัดไป">
            <ChevronRight className="h-4 w-4" />
          </Link>
          {date !== today && (
            <Link href="/admin" className="btn-ghost px-4 text-xs">
              วันนี้
            </Link>
          )}
        </div>
      </div>

      {/* 2-column KPI cards on Mobile/Tablet, 4-column on Desktop */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="คิวที่ใช้งาน" value={`${active.length} คิว`} />
        <Stat label="ยอดคาดว่าจะได้รับ" value={formatThb(expected)} />
        <Stat label="ชำระแล้ว" value={formatThb(collected)} accent="emerald" />
        <div className="card flex flex-col justify-between p-4">
          <p className="text-xs text-ink-muted">Google Sync ค้าง/ล้มเหลว</p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <span className={syncIssues ? 'text-xl font-semibold text-amber-600' : 'text-xl font-semibold'}>{syncIssues ?? 0}</span>
            {!!syncIssues && <RetrySyncButton />}
          </div>
        </div>
      </div>

      {error ? <p className="card p-6 text-sm text-red-700">{error.message}</p> : <BookingTable bookings={list} />}
    </div>
  )
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: 'emerald' }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={accent === 'emerald' ? 'mt-1 text-xl font-semibold text-emerald-700' : 'mt-1 text-xl font-semibold text-ink'}>
        {value}
      </p>
    </div>
  )
}
