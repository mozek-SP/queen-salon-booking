import { createSupabaseServer } from '@/lib/supabase/server'
import type { Service } from '@/lib/types'
import { ServiceEditor } from '@/components/admin/ServiceEditor'

export const dynamic = 'force-dynamic'

export default async function ServicesPage() {
  const supabase = await createSupabaseServer()
  const { data } = await supabase.from('services').select('*').order('category').order('sort_order')
  const services = (data ?? []) as Service[]

  return (
    <div>
      <h1 className="mb-2 font-serif text-2xl">บริการและราคา</h1>
      <p className="mb-6 text-sm text-ink-muted">
        การเปลี่ยนราคาจะมีผลกับการจองใหม่เท่านั้น — การจองเดิมเก็บราคา ณ เวลาที่จองไว้แล้ว (snapshot)
      </p>
      <ServiceEditor services={services} />
    </div>
  )
}
