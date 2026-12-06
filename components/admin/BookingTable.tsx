'use client'

import { useTransition } from 'react'
import clsx from 'clsx'
import { AlertTriangle, CheckCircle2, Clock, Loader2, RefreshCw } from 'lucide-react'
import type { BookingStatus, BookingWithCustomer, PaymentStatus } from '@/lib/types'
import { BOOKING_STATUSES, BOOKING_STATUS_LABEL, PAYMENT_STATUSES, PAYMENT_STATUS_LABEL, SOURCE_LABEL } from '@/lib/types'
import { formatThb, toLocalTimeStr } from '@/lib/time'
import { resyncBookingAction, updateBookingAction } from '@/app/admin/actions'

const SOURCE_COLOR: Record<string, string> = {
  line: 'bg-[#06C755]/10 text-[#06893b]',
  whatsapp: 'bg-emerald-50 text-emerald-700',
  facebook: 'bg-blue-50 text-blue-700',
  instagram: 'bg-pink-50 text-pink-700',
  web: 'bg-cream text-ink-soft',
}

export function BookingTable({ bookings }: { bookings: BookingWithCustomer[] }) {
  if (!bookings.length) {
    return <p className="card p-10 text-center text-sm text-ink-muted">ไม่มีการจองในวันนี้</p>
  }
  return (
    <div className="space-y-3">
      {bookings.map((b) => (
        <BookingRow key={b.id} b={b} />
      ))}
    </div>
  )
}

function BookingRow({ b }: { b: BookingWithCustomer }) {
  const [pending, start] = useTransition()
  const cancelled = b.booking_status === 'cancelled'

  const update = (patch: { booking_status?: BookingStatus; payment_status?: PaymentStatus }) => {
    if (patch.booking_status === 'cancelled' && !confirm(`ยืนยันยกเลิกการจอง ${b.booking_code}?`)) return
    start(async () => {
      const r = await updateBookingAction(b.id, patch)
      if (!r.ok) alert(r.error)
    })
  }

  return (
    <div className={clsx('card grid gap-3 p-4 md:grid-cols-[110px_1fr_auto] md:items-center', cancelled && 'opacity-60')}>
      <div>
        <p className="font-serif text-xl">
          {toLocalTimeStr(new Date(b.start_time), 'Asia/Bangkok')}
          <span className="text-sm text-ink-muted"> – {toLocalTimeStr(new Date(b.end_time), 'Asia/Bangkok')}</span>
        </p>
        <p className="font-mono text-[11px] text-ink-muted">{b.booking_code}</p>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{b.customer.name}</p>
          <a href={`tel:${b.customer.phone}`} className="text-sm text-champagne-dark underline-offset-2 hover:underline">
            {b.customer.phone}
          </a>
          <span className={clsx('rounded-full px-2 py-0.5 text-[10px] font-medium', SOURCE_COLOR[b.source_channel])}>
            {SOURCE_LABEL[b.source_channel]}
          </span>
          <SyncBadge b={b} />
        </div>
        <p className="mt-1 truncate text-sm text-ink-soft">{b.services_json.map((s) => s.name_th).join(' · ')}</p>
        {b.notes && <p className="mt-0.5 text-xs text-ink-muted">📝 {b.notes}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        <span className="mr-1 font-medium">{formatThb(Number(b.total_price_thb))}</span>
        <select
          className="rounded-lg border border-champagne-light bg-white px-2 py-1.5 text-xs"
          value={b.booking_status}
          disabled={pending}
          onChange={(e) => update({ booking_status: e.target.value as BookingStatus })}
        >
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {BOOKING_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <select
          className={clsx(
            'rounded-lg border px-2 py-1.5 text-xs',
            b.payment_status === 'paid' ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-champagne-light bg-white',
          )}
          value={b.payment_status}
          disabled={pending}
          onChange={(e) => update({ payment_status: e.target.value as PaymentStatus })}
        >
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PAYMENT_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        {pending && <Loader2 className="h-4 w-4 animate-spin text-champagne-dark" />}
      </div>
    </div>
  )
}

function SyncBadge({ b }: { b: BookingWithCustomer }) {
  const [pending, start] = useTransition()
  if (b.sync_status === 'synced') {
    return (
      <span title="Synced to Google" className="text-emerald-600">
        <CheckCircle2 className="h-3.5 w-3.5" />
      </span>
    )
  }
  const Icon = b.sync_status === 'failed' ? AlertTriangle : Clock
  return (
    <button
      title={b.sync_error ?? 'Sync pending'}
      disabled={pending}
      onClick={() => start(async () => void (await resyncBookingAction(b.id)))}
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]',
        b.sync_status === 'failed' ? 'bg-amber-50 text-amber-700' : 'bg-cream text-ink-muted',
      )}
    >
      {pending ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Icon className="h-3 w-3" />}
      {b.sync_status === 'failed' ? 'Sync ล้มเหลว' : 'รอ Sync'}
    </button>
  )
}
