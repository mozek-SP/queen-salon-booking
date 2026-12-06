'use client'

import { useState, useTransition } from 'react'
import clsx from 'clsx'
import { Loader2 } from 'lucide-react'
import type { Service } from '@/lib/types'
import { updateServiceAction } from '@/app/admin/actions'

export function ServiceEditor({ services }: { services: Service[] }) {
  return (
    <div className="card divide-y divide-champagne-light/50">
      {services.map((s) => (
        <Row key={s.id} s={s} />
      ))}
    </div>
  )
}

function Row({ s }: { s: Service }) {
  const [price, setPrice] = useState(String(s.price_thb))
  const [duration, setDuration] = useState(String(s.duration_mins))
  const [pending, start] = useTransition()
  const dirty = Number(price) !== Number(s.price_thb) || Number(duration) !== s.duration_mins

  const save = (patch: Parameters<typeof updateServiceAction>[1]) =>
    start(async () => {
      const r = await updateServiceAction(s.id, patch)
      if (!r.ok) alert(r.error)
    })

  return (
    <div className={clsx('grid items-center gap-3 p-4 sm:grid-cols-[1fr_110px_110px_auto]', !s.is_active && 'opacity-50')}>
      <div>
        <p className="text-[11px] uppercase tracking-wider text-champagne-dark">{s.category}</p>
        <p className="font-medium">{s.name_th}</p>
        <p className="text-xs text-ink-muted">{s.name_en}</p>
      </div>
      <label className="text-xs text-ink-muted">
        นาที
        <input className="input mt-1 py-2 text-sm" type="number" min={5} value={duration} onChange={(e) => setDuration(e.target.value)} />
      </label>
      <label className="text-xs text-ink-muted">
        ราคา (฿)
        <input className="input mt-1 py-2 text-sm" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <div className="flex items-center gap-2 sm:justify-end">
        {pending && <Loader2 className="h-4 w-4 animate-spin text-champagne-dark" />}
        {dirty && (
          <button className="btn-primary px-4 py-2 text-xs" disabled={pending} onClick={() => save({ price_thb: Number(price), duration_mins: Number(duration) })}>
            บันทึก
          </button>
        )}
        <button className="btn-ghost px-3 py-2 text-xs" disabled={pending} onClick={() => save({ is_active: !s.is_active })}>
          {s.is_active ? 'ปิดบริการ' : 'เปิดบริการ'}
        </button>
      </div>
    </div>
  )
}
