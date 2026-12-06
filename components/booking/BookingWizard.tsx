'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import clsx from 'clsx'
import { ArrowLeft, Calendar, Check, Clock, Loader2, Sparkles, X } from 'lucide-react'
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
  const [activeCategory, setActiveCategory] = useState<string>('ALL')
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
  }, [liff.inClient])

  // ---- Categories & totals ----
  const byCategory = useMemo(() => {
    const map = new Map<string, Service[]>()
    for (const s of services) {
      if (!map.has(s.category)) map.set(s.category, [])
      map.get(s.category)!.push(s)
    }
    return Array.from(map.entries())
  }, [services])

  const visibleCategories = useMemo(
    () => (activeCategory === 'ALL' ? byCategory : byCategory.filter(([cat]) => cat === activeCategory)),
    [byCategory, activeCategory],
  )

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
    <div className="pb-36 lg:pb-12">
      <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* LEFT COLUMN (Mobile full width, Desktop 8 cols) */}
        <div className="lg:col-span-8">
          {/* Stepper */}
          <div className="sticky top-0 z-20 -mx-4 bg-ivory/95 px-4 pb-3 pt-2 backdrop-blur lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pb-5">
            <div className="flex items-center gap-2">
              {step > 0 && (
                <button
                  onClick={back}
                  className="-ml-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:bg-cream"
                  aria-label="ย้อนกลับ"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <div className="flex flex-1 gap-2">
                {STEPS.map((label, i) => (
                  <div key={label} className="flex-1">
                    <div className={clsx('h-1.5 rounded-full transition-colors', i <= step ? 'bg-champagne' : 'bg-champagne-light/50')} />
                    <p className={clsx('mt-1.5 text-xs', i === step ? 'font-medium text-ink' : 'text-ink-muted')}>{label}</p>
                  </div>
                ))}
              </div>
            </div>
            {source !== 'web' && (
              <p className="mt-1 text-right text-[11px] uppercase tracking-wider text-ink-muted">via {SOURCE_LABEL[source]}</p>
            )}
          </div>

          {error && (
            <div className="animate-fade-up mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div key={step} className="animate-fade-up">
            {/* STEP 0 — Services */}
            {step === 0 && (
              <div className="space-y-5">
                <div className="flex items-end justify-between">
                  <h2 className="font-serif text-2xl sm:text-3xl">เลือกบริการ</h2>
                  <span className="text-xs text-ink-muted">เลือกได้มากกว่า 1 รายการ</span>
                </div>

                {/* Horizontally scrollable Category Tabs (snap scroll) */}
                {byCategory.length > 1 && (
                  <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
                    <button
                      type="button"
                      onClick={() => setActiveCategory('ALL')}
                      className={clsx(
                        'min-h-[44px] shrink-0 snap-start rounded-full border px-4 text-sm font-medium transition',
                        activeCategory === 'ALL'
                          ? 'border-ink bg-ink text-ivory shadow-luxe'
                          : 'border-champagne-light bg-white text-ink-soft hover:border-champagne',
                      )}
                    >
                      ทั้งหมด ({services.length})
                    </button>
                    {byCategory.map(([cat, items]) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={clsx(
                          'min-h-[44px] shrink-0 snap-start rounded-full border px-4 text-sm font-medium transition',
                          activeCategory === cat
                            ? 'border-ink bg-ink text-ivory shadow-luxe'
                            : 'border-champagne-light bg-white text-ink-soft hover:border-champagne',
                        )}
                      >
                        {cat} ({items.length})
                      </button>
                    ))}
                  </div>
                )}

                {visibleCategories.map(([category, items]) => (
                  <section key={category} className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-dark">{category}</h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {items.map((s) => {
                        const on = selected.includes(s.id)
                        return (
                          <button
                            type="button"
                            key={s.id}
                            onClick={() => toggle(s.id)}
                            className={clsx(
                              'flex min-h-[88px] w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left transition active:scale-[0.99]',
                              on ? 'border-champagne ring-1 ring-champagne/40 shadow-luxe' : 'border-champagne-light/60 hover:border-champagne/60',
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-medium leading-snug text-ink">{s.name_th}</p>
                              <p className="mt-0.5 truncate text-xs text-ink-muted">{s.name_en}</p>
                              <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-soft">
                                <Clock className="h-3.5 w-3.5 shrink-0" /> {formatDuration(s.duration_mins)}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1.5">
                              <p className="font-semibold text-ink">{formatThb(Number(s.price_thb))}</p>
                              <span
                                className={clsx(
                                  'inline-flex h-6 w-6 items-center justify-center rounded-full border transition',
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
              <div className="space-y-6">
                <h2 className="font-serif text-2xl sm:text-3xl">เลือกวันและเวลา</h2>

                {/* Horizontal Date Strip (min-h 44px+) */}
                <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
                  {dates.map(({ date: d, closed }) => {
                    const [, m, day] = d.split('-').map(Number)
                    const on = d === date
                    return (
                      <button
                        type="button"
                        key={d}
                        disabled={closed}
                        onClick={() => setDate(d)}
                        className={clsx(
                          'flex min-h-[72px] w-16 shrink-0 snap-start flex-col items-center justify-center rounded-2xl border py-2 transition',
                          on ? 'border-ink bg-ink text-ivory shadow-luxe' : 'border-champagne-light bg-white text-ink hover:border-champagne',
                          closed && 'opacity-30',
                        )}
                      >
                        <span className="text-[11px]">{TH_WEEKDAYS[weekdayOf(d)]}</span>
                        <span className="text-lg font-semibold leading-tight">{day}</span>
                        <span className="text-[10px] opacity-75">{TH_MONTHS[m - 1]}</span>
                      </button>
                    )
                  })}
                </div>

                <div>
                  <p className="mb-3 flex items-center gap-1.5 text-sm text-ink-soft">
                    <Calendar className="h-4 w-4 text-champagne-dark" />
                    <span>
                      {selectedDateLabel} · ใช้เวลา {formatDuration(totalDuration)}
                    </span>
                  </p>

                  {slotsLoading ? (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div key={i} className="min-h-[44px] animate-pulse rounded-xl bg-champagne-light/40" />
                      ))}
                    </div>
                  ) : dayClosed ? (
                    <p className="card p-6 text-center text-sm text-ink-muted">ร้านปิดหรือไม่เปิดรับจองในวันนี้</p>
                  ) : slots.filter((s) => s.available).length === 0 ? (
                    <p className="card p-6 text-center text-sm text-ink-muted">ไม่มีช่วงเวลาว่างสำหรับวันนี้ กรุณาเลือกวันอื่น</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {slots.map((s) => (
                        <button
                          type="button"
                          key={s.start}
                          disabled={!s.available}
                          onClick={() => setSlot(s)}
                          className={clsx(
                            'min-h-[44px] rounded-xl border px-2 py-2.5 text-sm font-medium transition active:scale-[0.98]',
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
                <h2 className="font-serif text-2xl sm:text-3xl">ข้อมูลติดต่อ</h2>
                {liff.userId && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#06C755]/10 px-4 py-3 text-xs text-[#06893b]">
                    <span>
                      เชื่อมต่อกับ LINE แล้ว{liff.displayName ? ` (${liff.displayName})` : ''} — เราจะส่งยืนยันการจองทาง LINE
                    </span>
                    {liff.displayName && !name && (
                      <button
                        type="button"
                        onClick={() => setName(liff.displayName!)}
                        className="rounded-full bg-white/90 px-3 py-1 font-medium text-[#06893b] shadow-sm hover:bg-white"
                      >
                        ใช้ชื่อ LINE
                      </button>
                    )}
                  </div>
                )}
                {liff.error && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                    เชื่อมต่อ LINE ไม่สำเร็จ ({liff.error}) — ยังสามารถจองได้ปกติค่ะ
                  </p>
                )}
                <div className="card space-y-4 p-5">
                  <div>
                    <label className="label" htmlFor="name">
                      ชื่อเล่น (สำหรับเรียกคิวที่ร้าน)
                    </label>
                    <input
                      id="name"
                      type="text"
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="เช่น คุณเมย์, คุณแอน"
                      autoComplete="nickname"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="phone">
                      เบอร์โทรศัพท์
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      className="input"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="08x-xxx-xxxx"
                    />
                    {phone && !phoneValid && <p className="mt-1 text-xs text-red-600">กรุณากรอกเบอร์โทรให้ถูกต้อง (9–15 หลัก)</p>}
                  </div>
                  <div>
                    <label className="label" htmlFor="notes">
                      หมายเหตุเพิ่มเติม (ถ้ามี)
                    </label>
                    <textarea
                      id="notes"
                      className="input min-h-[100px]"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="เช่น ความยาวผม, ช่างที่ต้องการ, แพ้ผลิตภัณฑ์"
                      maxLength={500}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3 — Confirm */}
            {step === 3 && slot && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl sm:text-3xl">ตรวจสอบและยืนยันการจอง</h2>
                <div className="card divide-y divide-champagne-light/50">
                  <div className="p-4 sm:p-5">
                    <p className="text-xs text-ink-muted">วันและเวลา</p>
                    <p className="mt-0.5 font-medium text-ink">
                      {selectedDateLabel} · {slot.time} น.
                    </p>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="mb-2 text-xs text-ink-muted">บริการที่เลือก</p>
                    <ul className="space-y-2">
                      {selectedServices.map((s) => (
                        <li key={s.id} className="flex justify-between gap-3 text-sm">
                          <span>
                            {s.name_th} <span className="text-ink-muted">({s.duration_mins} นาที)</span>
                          </span>
                          <span className="shrink-0 font-medium">{formatThb(Number(s.price_thb))}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="text-xs text-ink-muted">ข้อมูลผู้จอง</p>
                    <p className="mt-0.5 font-medium text-ink">{name}</p>
                    <p className="text-sm text-ink-soft">{phone}</p>
                    {notes && <p className="mt-1 text-sm text-ink-soft">หมายเหตุ: {notes}</p>}
                  </div>
                  <div className="flex items-center justify-between p-4 sm:p-5">
                    <span className="text-sm text-ink-soft">ยอดรวม · {formatDuration(totalDuration)}</span>
                    <span className="font-serif text-2xl text-ink">{formatThb(totalPrice)}</span>
                  </div>
                </div>
                <PayAtStoreBadge />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN — Desktop Sticky Order Summary Card (>= 1024px) */}
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="card sticky top-6 space-y-5 p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-serif text-xl text-ink">
                <Sparkles className="h-4 w-4 text-champagne-dark" /> สรุปรายการจอง
              </h3>
              {source !== 'web' && (
                <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-medium text-ink-soft">
                  {SOURCE_LABEL[source]}
                </span>
              )}
            </div>

            {selectedServices.length === 0 ? (
              <p className="rounded-xl bg-cream/60 p-4 text-center text-sm text-ink-muted">ยังไม่ได้เลือกบริการ</p>
            ) : (
              <ul className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                {selectedServices.map((s) => (
                  <li key={s.id} className="flex items-start justify-between gap-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-snug text-ink">{s.name_th}</p>
                      <p className="text-xs text-ink-muted">{formatDuration(s.duration_mins)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-medium">{formatThb(Number(s.price_thb))}</span>
                      {step === 0 && (
                        <button
                          type="button"
                          onClick={() => toggle(s.id)}
                          aria-label={`ลบ ${s.name_th}`}
                          className="rounded-full p-1 text-ink-muted hover:bg-cream hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {date && slot && (
              <div className="rounded-xl bg-cream/70 px-3.5 py-2.5 text-sm">
                <p className="text-xs text-ink-muted">วันและเวลาที่เลือก</p>
                <p className="font-medium text-ink">
                  {selectedDateLabel} · {slot.time} น.
                </p>
              </div>
            )}

            <div className="border-t border-champagne-light/60 pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-ink-soft">ระยะเวลารวม</span>
                <span className="text-sm font-medium text-ink">{formatDuration(totalDuration || 0)}</span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-sm text-ink-soft">ยอดรวมทั้งหมด</span>
                <span className="font-serif text-2xl text-ink">{formatThb(totalPrice)}</span>
              </div>
              <p className="mt-2 text-xs text-champagne-dark">ชำระเงินที่หน้าร้านตามยอดที่จอง (Pay at Store)</p>
            </div>

            {step < 3 ? (
              <button type="button" onClick={next} disabled={!canNext} className="btn-primary w-full">
                ถัดไป
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={submitting} className="btn-primary w-full">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'ยืนยันการจอง'}
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* MOBILE & TABLET STICKY BOTTOM SUMMARY BAR (< 1024px) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-champagne-light/70 bg-white/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink-muted">
              {selected.length} บริการ · {formatDuration(totalDuration || 0)}
            </p>
            <p className="font-serif text-xl text-ink">{formatThb(totalPrice)}</p>
          </div>
          {step < 3 ? (
            <button type="button" onClick={next} disabled={!canNext} className="btn-primary min-w-[140px]">
              ถัดไป
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={submitting} className="btn-primary min-w-[140px]">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'ยืนยันการจอง'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
