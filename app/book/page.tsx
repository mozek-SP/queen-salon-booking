import { Suspense } from 'react'
import { BrandHeader } from '@/components/BrandHeader'
import { BookingWizard } from '@/components/booking/BookingWizard'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Service, ShopSettings } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function BookPage() {
  let services: Service[] | null = null
  let settings: ShopSettings | null = null
  let errMsg: string | null = null

  try {
    const supabase = createAdminClient()
    const [{ data: sData, error: sErr }, { data: setData, error: setErr }] = await Promise.all([
      supabase.from('services').select('*').eq('is_active', true).order('category').order('sort_order'),
      supabase.from('shop_settings').select('*').eq('id', 1).single(),
    ])
    if (sErr || setErr || !setData) {
      errMsg = sErr?.message ?? setErr?.message ?? 'Missing shop_settings row'
    } else {
      services = (sData ?? []) as Service[]
      settings = setData as ShopSettings
    }
  } catch (e) {
    errMsg = (e as Error).message
  }

  if (errMsg || !settings) {
    return (
      <main className="mx-auto min-h-[100dvh] max-w-lg px-4">
        <BrandHeader compact />
        <div className="card p-6 text-center text-sm text-ink-soft">
          ระบบจองขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง
          <p className="mt-2 text-xs text-ink-muted">{errMsg}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto min-h-[100dvh] max-w-6xl px-4 lg:px-6">
      <BrandHeader compact />
      <Suspense>
        <BookingWizard services={services ?? []} settings={settings} />
      </Suspense>
    </main>
  )
}
