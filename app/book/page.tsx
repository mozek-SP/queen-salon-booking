import { Suspense } from 'react'
import { BrandHeader } from '@/components/BrandHeader'
import { BookingWizard } from '@/components/booking/BookingWizard'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Service, ShopSettings } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function BookPage() {
  const supabase = createAdminClient()
  const [{ data: services, error: sErr }, { data: settings, error: setErr }] = await Promise.all([
    supabase.from('services').select('*').eq('is_active', true).order('category').order('sort_order'),
    supabase.from('shop_settings').select('*').eq('id', 1).single(),
  ])

  if (sErr || setErr || !settings) {
    return (
      <main className="mx-auto max-w-lg px-5">
        <BrandHeader compact />
        <div className="card p-6 text-center text-sm text-ink-soft">
          ระบบจองขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง
          <p className="mt-2 text-xs text-ink-muted">{sErr?.message ?? setErr?.message}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-lg">
      <BrandHeader compact />
      <Suspense>
        <BookingWizard services={(services ?? []) as Service[]} settings={settings as ShopSettings} />
      </Suspense>
    </main>
  )
}
