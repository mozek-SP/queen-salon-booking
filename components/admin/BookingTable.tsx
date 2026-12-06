'use client'

import { useTransition } from 'react'
import clsx from 'clsx'
import { AlertTriangle, Check, CheckCircle2, Clock, Loader2, Phone, RefreshCw, XCircle } from 'lucide-react'
import type { BookingStatus, BookingWithCustomer, PaymentStatus } from '@/lib/types'
import { BOOKING_STATUSES, BOOKING_STATUS_LABEL, PAYMENT_STATUSES, PAYMENT_STATUS_LABEL, SOURCE_LABEL } from '@/lib/types'
import { formatThb, toLocalTimeStr } from '@/lib/time'
import { resyncBookingAction, updateBookingAction } from '@/app/admin/actions'

const SOURCE_COLOR: Record<string, string> = {
  line: 'bg-[#06C755]/15 text-[#057a35]',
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
    <>
      {/* DESKTOP DATA TABLE (>= 1024px) */}
      <div className="card hidden overflow-hidden lg:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-champagne-light/70 bg-cream/60 text-xs font-medium uppercase tracking-wider text-ink-soft">
                <th className="px-4 py-3.5">รหัส / เวลา</th>
                <th className="px-4 py-3.5">ลูกค้า</th>
                <th className="px-4 py-3.5">ช่องทาง</th>
                <th className="px-4 py-3.5">บริการ</th>
                <th className="px-4 py-3.5 text-right">ราคา</th>
                <th className="px-4 py-3.5">การชำระเงิน</th>
                <th className="px-4 py-3.5">สถานะ / จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-champagne-light/50">
              {bookings.map((b) => (
                <DesktopRow key={b.id} b={b} />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MOBILE & TABLET BOOKING CARDS (< 1024px) */}
      <div className="space-y-3 lg:hidden">
        {bookings.map((b) => (
          <MobileCard key={b.id} b={b} />
        ))}
      </div>
    </>
  )
}

function DesktopRow({ b }: { b: BookingWithCustomer }) {
  const [pending, start] = useTransition()
  const cancelled = b.booking_status === 'cancelled'
  const paid = b.payment_status === 'paid'

  const update = (patch: { booking_status?: BookingStatus; payment_status?: PaymentStatus }) => {
    if (patch.booking_status === 'cancelled' && !confirm(`ยืนยันยกเลิกการจอง ${b.booking_code}?`)) return
    start(async () => {
      const r = await updateBookingAction(b.id, patch)
      if (!r.ok) alert(r.error)
    })
  }

  return (
    <tr className={clsx('transition hover:bg-cream/30', cancelled && 'opacity-55')}>
      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        <p className="font-serif text-base font-medium text-ink">
          {toLocalTimeStr(new Date(b.start_time), 'Asia/Bangkok')} – {toLocalTimeStr(new Date(b.end_time), 'Asia/Bangkok')}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5">
          <span className="font-mono text-[11px] text-ink-muted">{b.booking_code}</span>
          <SyncBadge b={b} />
        </div>
      </td>

      <td className="px-4 py-3.5 align-top">
        <p className="font-medium text-ink">{b.customer.name}</p>
        <a href={`tel:${b.customer.phone}`} className="text-xs text-champagne-dark hover:underline">
          {b.customer.phone}
        </a>
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        <span className={clsx('inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium', SOURCE_COLOR[b.source_channel])}>
          {SOURCE_LABEL[b.source_channel]}
        </span>
      </td>

      <td className="max-w-[260px] px-4 py-3.5 align-top">
        <p className="line-clamp-2 text-ink-soft">{b.services_json.map((s) => s.name_th).join(' · ')}</p>
        {b.notes && <p className="mt-1 text-xs text-ink-muted">📝 {b.notes}</p>}
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 text-right align-top font-semibold text-ink">
        {formatThb(Number(b.total_price_thb))}
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        <select
          className={clsx(
            'select-input',
            paid ? 'border-emerald-300 bg-emerald-50 font-medium text-emerald-800' : 'border-champagne-light bg-white',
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
      </td>

      <td className="whitespace-nowrap px-4 py-3.5 align-top">
        <div className="flex items-center gap-1.5">
          <select
            className="select-input"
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
          {!paid && !cancelled && (
            <button
              type="button"
              disabled={pending}
              onClick={() => update({ payment_status: 'paid', booking_status: 'completed' })}
              title="ชำระเงินแล้ว"
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-40"
            >
              <Check className="h-3.5 w-3.5" /> ชำระแล้ว
            </button>
          )}
          {pending && <Loader2 className="h-4 w-4 animate-spin text-champagne-dark" />}
        </div>
      </td>
    </tr>
  )
}

function MobileCard({ b }: { b: BookingWithCustomer }) {
  const [pending, start] = useTransition()
  const cancelled = b.booking_status === 'cancelled'
  const paid = b.payment_status === 'paid'

  const update = (patch: { booking_status?: BookingStatus; payment_status?: PaymentStatus }) => {
    if (patch.booking_status === 'cancelled' && !confirm(`ยืนยันยกเลิกการจอง ${b.booking_code}?`)) return
    start(async () => {
      const r = await updateBookingAction(b.id, patch)
      if (!r.ok) alert(r.error)
    })
  }

  return (
    <article className={clsx('card space-y-3 p-4', cancelled && 'opacity-60')}>
      {/* Header: Time + Price + Badges */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-serif text-xl leading-tight text-ink">
            {toLocalTimeStr(new Date(b.start_time), 'Asia/Bangkok')}
            <span className="text-sm text-ink-muted"> – {toLocalTimeStr(new Date(b.end_time), 'Asia/Bangkok')}</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs text-ink-muted">{b.booking_code}</span>
            <span className={clsx('rounded-full px-2 py-0.5 text-[11px] font-medium', SOURCE_COLOR[b.source_channel])}>
              {SOURCE_LABEL[b.source_channel]}
            </span>
            <SyncBadge b={b} />
          </div>
        </div>
        <div className="text-right">
          <p className="font-serif text-xl font-semibold text-ink">{formatThb(Number(b.total_price_thb))}</p>
          <span
            className={clsx(
              'mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium',
              paid ? 'bg-emerald-50 text-emerald-700' : 'bg-cream text-ink-soft',
            )}
          >
            {PAYMENT_STATUS_LABEL[b.payment_status]}
          </span>
        </div>
      </div>

      {/* Customer + Services */}
      <div className="rounded-xl bg-cream/50 p-3 text-sm">
        <div className="flex items-center justify-between gap-2">
          <p className="font-medium text-ink">{b.customer.name}</p>
          <a
            href={`tel:${b.customer.phone}`}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-white px-3 text-xs font-medium text-champagne-dark shadow-sm"
          >
            <Phone className="h-3.5 w-3.5" /> {b.customer.phone}
          </a>
        </div>
        <p className="mt-1.5 text-ink-soft">{b.services_json.map((s) => s.name_th).join(' · ')}</p>
        {b.notes && <p className="mt-1 text-xs text-ink-muted">📝 {b.notes}</p>}
      </div>

      {/* Status Selector + Large Tap Targets for Staff on Phone/iPad */}
      <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
        <select
          className="select-input w-full sm:w-auto sm:min-w-[150px]"
          value={b.booking_status}
          disabled={pending}
          onChange={(e) => update({ booking_status: e.target.value as BookingStatus })}
        >
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              สถานะ: {BOOKING_STATUS_LABEL[s]}
            </option>
          ))}
        </select>

        <div className="grid flex-1 grid-cols-2 gap-2">
          <button
            type="button"
            disabled={pending || paid || cancelled}
            onClick={() => update({ payment_status: 'paid', booking_status: 'completed' })}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {paid ? 'ชำระแล้ว' : 'ชำระเงินแล้ว'}
          </button>

          <button
            type="button"
            disabled={pending || cancelled}
            onClick={() => update({ booking_status: 'cancelled' })}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-700 transition hover:bg-red-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <XCircle className="h-4 w-4" />
            {cancelled ? 'ยกเลิกแล้ว' : 'ยกเลิก'}
          </button>
        </div>
      </div>
    </article>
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
      type="button"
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
