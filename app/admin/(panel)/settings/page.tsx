import { createSupabaseServer } from '@/lib/supabase/server'
import type { ShopSettings } from '@/lib/types'
import { updateSettingsAction } from '../../actions'

export const dynamic = 'force-dynamic'
const WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์']

export default async function SettingsPage() {
  const supabase = await createSupabaseServer()
  const { data } = await supabase.from('shop_settings').select('*').eq('id', 1).single()
  const s = data as ShopSettings
  const closedWeekdays = s.closed_days.filter((d): d is number => typeof d === 'number')
  const closedDates = s.closed_days.filter((d): d is string => typeof d === 'string')

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 font-serif text-2xl">ตั้งค่าร้าน</h1>
      <form action={updateSettingsAction} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="เวลาเปิด" name="open_time" type="time" defaultValue={s.open_time.slice(0, 5)} />
          <Field label="เวลาปิด" name="close_time" type="time" defaultValue={s.close_time.slice(0, 5)} />
          <Field label="ช่วงห่างของ Slot (นาที)" name="slot_interval_mins" type="number" defaultValue={s.slot_interval_mins} />
          <Field label="จำนวนคิวพร้อมกันสูงสุด (ช่าง/เก้าอี้)" name="max_concurrent_bookings" type="number" defaultValue={s.max_concurrent_bookings} />
          <Field label="ต้องจองล่วงหน้าอย่างน้อย (นาที)" name="min_lead_time_mins" type="number" defaultValue={s.min_lead_time_mins} />
          <Field label="เปิดให้จองล่วงหน้าได้สูงสุด (วัน)" name="max_advance_days" type="number" defaultValue={s.max_advance_days} />
        </div>

        <div>
          <p className="label">วันหยุดประจำสัปดาห์</p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d, i) => (
              <label key={d} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-champagne-light px-3 py-1.5 text-sm has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-ivory">
                <input type="checkbox" name="closed_weekdays" value={i} defaultChecked={closedWeekdays.includes(i)} className="sr-only" />
                {d}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="closed_dates">วันหยุดพิเศษ (YYYY-MM-DD คั่นด้วยจุลภาคหรือขึ้นบรรทัดใหม่)</label>
          <textarea id="closed_dates" name="closed_dates" className="input min-h-[80px] font-mono text-sm" defaultValue={closedDates.join('\n')} />
        </div>

        <button className="btn-primary">บันทึก</button>
      </form>
    </div>
  )
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={props.name}>{label}</label>
      <input id={props.name} className="input" required {...props} />
    </div>
  )
}
