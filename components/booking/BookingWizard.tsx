'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import clsx from 'clsx'
import { ArrowLeft, Check, Clock, Loader2 } from 'lucide-react'
import type { Service, ShopSettings, SourceChannel } from '@/lib/types'
import { SOURCE_LABEL, parseSource } from '@/lib/types'
import { useLiff } from '@/lib/liff'
import { PayAtStoreBadge } from './PayAtStoreBadge'
import { addDays, formatDuration, formatThb, toLocalDateStr, weekdayOf } from '@/lib/time'

interface Slot {
  time: string
  start: string
  available: boolean
}

const STEPS = ['บริการ', 'วันและเวลา', 'ข้อมูลติดต่อ', 'ยืนยัน'] as const
const SOURCE_KEY = 'qs_source'
const TH_WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']
const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

export function BookingWizard({ services, settings }: { services: Service[]; settings: ShopSettings }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const liff = useLiff()

  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [date, setDate] = useState<string | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [dayClosed, setDayClosed] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [source, setSource] = useState<SourceChannel>('web')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ---- Channel tracking: URL param → sessionStorage → LIFF context ----
  useEffect(() => {
    const fromUrl = searchParams.get('source')
    if (fromUrl) {
      const s = parseSource(fromUrl)
      sessionStorage.setItem(SOURCE_KEY, s)
      setSource(s)
    } else {
      const stored = sessionStorage.getItem(SOURCE_KEY)
      if (stored) setSource(parseSource(stored))
    }
  }, [searchParams])

  useEffect(() => {
    if (liff.inClient) {
      setSource('line')
      sessionStorage.setItem(SOURCE_KEY, 'line')
    }
    if (liff.displayName) setName((n) => n || liff.displayName!)
  }, [liff.inClient, liff.displayName])

  // ---- Derived totals ----
  const byCategory = useMemo(() => {
    const map = new Map<string, Service[]>()
    for (const s of services) {
      if (!map.has(s.category)) map.set(s.category, [])
      map.get(s.category)!.push(s)
    }
    return Array.from(map.entries())
  }, [services])

  const selectedServices = useMemo(() => services.filter((s) => selected.includes(s.id)), [services, selected])
  const totalDuration = selectedServices.reduce((a, s) => a + s.duration_mins, 0)
  const totalPrice = selectedServices.reduce((a, s) => a + Number(s.price_thb), 0)

  // ---- Date strip ----
  const dates = useMemo(() => {
    const today = toLocalDateStr(new Date(), settings.timezone)
    const span = Math.min(settings.max_advance_days, 60)
    return Array.from({ length: span + 1 }, (_, i) => {
      const d = addDays(today, i)
      const closed = settings.closed_days.includes(weekdayOf(d)) || settings.closed_days.includes(d)
      return { date: d, closed }
    })
  }, [settings])

  useEffect(() => {
    if (!date) {
      const first = dates.find((d) => !d.closed)
      if (first) setDate(first.date)
    }
  }, [dates, date])

  // ---- Availability ----
  const loadSlots = useCallback(async () => {
    if (!date || totalDuration === 0) return
    setSlotsLoading(true)
    setSlot(null)
    try {
      const res = await fetch(`/api/availability?date=${date}&duration=${totalDuration}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      setSlots(json.slots ?? [])
      setDayClosed(Boolean(json.closed))
    } catch (e) {
      setError((e as Error).message || 'โหลดเวลาว่างไม่สำเร็จ')
      setSlots([])
    } finally {
      setSlotsLoading(false)
    }
  }, [date, totalDuration])

  useEffect(() => {
    if (step === 1) loadSlots()
  }, [step, loadSlots])

  // ---- Actions ----
  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    setSlot(null)
  }

  const phoneValid = /^\+?[0-9]{9,15}$/.test(phone.replace(/[\s-]/g, ''))
  const canNext = [selected.length > 0, Boolean(slot), name.trim().length > 0 && phoneValid, true][step]

  const next = () => {
    setError(null)
    if (step < 3) setStep(step + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const back = () => {
    setError(null)
    if (step > 0) setStep(step - 1)
  }

  const submit = async () => {
    if (!slot) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name.trim(),
          phone: phone.trim(),
          serviceIds: selected,
          startTime: slot.start,
          source,
          lineUserId: liff.userId,
          notes: notes.trim() || null,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        if (json.code === 'SLOT_UNAVAILABLE' || json.code === 'TOO_SOON') {
          setStep(1)
          await loadSlots()
        }
        throw new Error(json.error || 'จองไม่สำเร็จ')
      }
      sessionStorage.removeItem(SOURCE_KEY)
      router.push(`/booking/${json.booking.booking_code}?new=1`)
    } catch (e) {
      setError((e as Error).message)
      setSubmitting(false)
    }
  }

  const selectedDateLabel = date
    ? (() => {
        const [y, m, d] = date.split('-').map(Number)
        return `${TH_WEEKDAYS[weekdayOf(date)]} ${d} ${TH_MONTHS[m - 1]} ${y + 543}`
      })()
    : ''

  return (
    <div className="pb-40">
      {/* Stepper */}
      <div className="sticky top-0 z-20 bg-ivory/95 px-5 pb-3 pt-1 backdrop-blur">
        <div className="flex items-center gap-2">
          {step > 0 && (
            <button onClick={back} className="-ml-1 rounded-full p-1.5 text-ink-soft hover:bg-cream" aria-label="ย้อนกลับ">
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div className="flex flex-1 gap-1.5">
            {STEPS.map((label, i) => (
              <div key={label} className="flex-1">
                <div className={clsx('h-1 rounded-full transition-colors', i <= step ? 'bg-champagne' : 'bg-champagne-light/50')} />
                <p className={clsx('mt-1 text-[11px]', i === step ? 'font-medium text-ink' : 'text-ink-muted')}>{label}</p>
              </div>
            ))}
          </div>
        </div>
        {source !== 'web' && (
          <p className="mt-1 text-right text-[10px] uppercase tracking-wider text-ink-muted">via {SOURCE_LABEL[source]}</p>
        )}
      </div>

      {error && (
        <div className="animate-fade-up mx-5 mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div key={step} className="animate-fade-up px-5">
        {/* STEP 0 — Services */}
        {step === 0 && (
          <div className="space-y-6">
            <h2 className="font-serif text-2xl">เลือกบริการ</h2>
            {byCategory.map(([category, items]) => (
              <section key={category}>
                <h3 className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-champagne-dark">{category}</h3>
                <div className="space-y-2">
                  {items.map((s) => {
                    const on = selected.includes(s.id)
                    return (
                      <button
                        key={s.id}
                        onClick={() => toggle(s.id)}
                        className={clsx(
                          'flex w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left transition active:scale-[0.99]',
                          on ? 'border-champagne shadow-luxe' : 'border-champagne-light/60',
                        )}
                      >
                        <div className="flex-1">
                          <p className="font-medium text-ink">{s.name_th}</p>
                          <p className="text-xs text-ink-muted">{s.name_en}</p>
                          <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
                            <Clock className="h-3.5 w-3.5" /> {formatDuration(s.duration_mins)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-ink">{formatThb(Number(s.price_thb))}</p>
                          <span
                            className={clsx(
                              'mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full border transition',
                              on ? 'border-champagne bg-champagne text-white' : 'border-champagne-light',
                            )}
                          >
                            {on && <Check className="h-4 w-4" />}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
            {services.length === 0 && <p className="text-sm text-ink-muted">ยังไม่มีบริการที่เปิดให้จอง</p>}
          </div>
        )}

        {/* STEP 1 — Date & time */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-serif text-2xl">เลือกวันและเวลา</h2>
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
              {dates.map(({ date: d, closed }) => {
                const [, m, day] = d.split('-').map(Number)
                const on = d === date
                return (
                  <button
                    key={d}
                    disabled={closed}
                    onClick={() => setDate(d)}
                    className={clsx(
                      'flex w-16 shrink-0 flex-col items-center rounded-2xl border py-2.5 transition',
                      on ? 'border-ink bg-ink text-ivory' : 'border-champagne-light bg-white text-ink',
                      closed && 'opacity-30',
                    )}
                  >
                    <span className="text-[11px]">{TH_WEEKDAYS[weekdayOf(d)]}</span>
                    <span className="text-lg font-medium leading-tight">{day}</span>
                    <span className="text-[10px] opacity-70">{TH_MONTHS[m - 1]}</span>
                  </button>
                )
              })}
            </div>

            <div>
              <p className="mb-2 text-sm text-ink-soft">
                {selectedDateLabel} · ใช้เวลา {formatDuration(totalDuration)}
              </p>
              {slotsLoading ? (
                <div className="flex justify-center py-10 text-champagne-dark">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : dayClosed ? (
                <p className="card p-6 text-center text-sm text-ink-muted">ร้านปิดหรือไม่เปิดรับจองในวันนี้</p>
              ) : slots.filter((s) => s.available).length === 0 ? (
                <p className="card p-6 text-center text-sm text-ink-muted">ไม่มีช่วงเวลาว่างสำหรับวันนี้ กรุณาเลือกวันอื่น</p>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {slots.map((s) => (
                    <button
                      key={s.start}
                      disabled={!s.available}
                      onClick={() => setSlot(s)}
                      className={clsx(
                        'rounded-xl border py-2.5 text-sm transition',
                        slot?.start === s.start
                          ? 'border-champagne bg-champagne text-white shadow-luxe'
                          : s.available
                            ? 'border-champagne-light bg-white text-ink hover:border-champagne'
                            : 'border-transparent bg-cream/60 text-ink-muted/50 line-through',
                      )}
                    >
                      {s.time}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2 — Customer details */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl">ข้อมูลติดต่อ</h2>
            {liff.userId && (
              <p className="rounded-xl bg-[#06C755]/10 px-4 py-2 text-xs text-[#06893b]">เชื่อมต่อกับ LINE แล้ว — เราจะส่งยืนยันการจองทาง LINE</p>
            )}
            <div>
              <label className="label" htmlFor="name">ชื่อ</label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อของคุณ" autoComplete="name" />
            </div>
            <div>
              <label className="label" htmlFor="phone">เบอร์โทรศัพท์</label>
              <input
                id="phone"
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08x-xxx-xxxx"
                inputMode="tel"
                autoComplete="tel"
              />
              {phone && !phoneValid && <p className="mt-1 text-xs text-red-600">กรุณากรอกเบอร์โทรให้ถูกต้อง</p>}
            </div>
            <div>
              <label className="label" htmlFor="notes">หมายเหตุ (ถ้ามี)</label>
              <textarea
                id="notes"
                className="input min-h-[90px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="เช่น ความยาวผม, ช่างที่ต้องการ, แพ้ผลิตภัณฑ์"
                maxLength={500}
              />
            </div>
          </div>
        )}

        {/* STEP 3 — Confirm */}
        {step === 3 && slot && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl">ยืนยันการจอง</h2>
            <div className="card divide-y divide-champagne-light/50">
              <div className="p-4">
                <p className="text-xs text-ink-muted">วันและเวลา</p>
                <p className="font-medium">{selectedDateLabel} · {slot.time} น.</p>
              </div>
              <div className="p-4">
                <p className="mb-2 text-xs text-ink-muted">บริการ</p>
                <ul className="space-y-1.5">
                  {selectedServices.map((s) => (
                    <li key={s.id} className="flex justify-between text-sm">
                      <span>
                        {s.name_th} <span className="text-ink-muted">({s.duration_mins} นาที)</span>
                      </span>
                      <span>{formatThb(Number(s.price_thb))}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-4">
                <p className="text-xs text-ink-muted">ผู้จอง</p>
                <p className="font-medium">{name}</p>
                <p className="text-sm text-ink-soft">{phone}</p>
                {notes && <p className="mt-1 text-sm text-ink-soft">หมายเหตุ: {notes}</p>}
              </div>
              <div className="flex items-center justify-between p-4">
                <span className="text-sm text-ink-soft">ยอดรวม · {formatDuration(totalDuration)}</span>
                <span className="font-serif text-2xl text-ink">{formatThb(totalPrice)}</span>
              </div>
            </div>
            <PayAtStoreBadge />
          </div>
        )}
      </div>

      {/* Sticky summary bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-champagne-light/60 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center gap-4 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex-1">
            <p className="text-xs text-ink-muted">
              {selected.length} บริการ · {formatDuration(totalDuration || 0)}
            </p>
            <p className="font-serif text-xl text-ink">{formatThb(totalPrice)}</p>
          </div>
          {step < 3 ? (
            <button onClick={next} disabled={!canNext} className="btn-primary min-w-[140px]">
              ถัดไป
            </button>
          ) : (
            <button onClick={submit} disabled={submitting} className="btn-primary min-w-[140px]">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'ยืนยันการจอง'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
