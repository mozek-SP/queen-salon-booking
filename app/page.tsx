import Link from 'next/link'
import { CalendarHeart, Sparkles, Wallet } from 'lucide-react'
import { BrandHeader } from '@/components/BrandHeader'
import { parseSource } from '@/lib/types'

export default async function Home({ searchParams }: { searchParams: Promise<{ source?: string }> }) {
  const { source } = await searchParams
  const src = parseSource(source)
  const bookHref = src === 'web' ? '/book' : `/book?source=${src}`

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pb-10">
      <BrandHeader showNav />

      <section className="animate-fade-up mt-6 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-champagne-dark">Thonglor · Bangkok</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-ink">
          Your Moment of
          <br />
          <span className="italic text-champagne-dark">Royal Pampering</span>
        </h1>
        <div className="gold-divider my-6" />
        <p className="text-sm leading-relaxed text-ink-soft">
          ทำผม เฮดสปา และทรีทเมนต์ระดับพรีเมียม
          <br />
          เลือกบริการ เลือกเวลา จองได้ทันที — ชำระเงินที่หน้าร้าน
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Link href={bookHref} className="btn-primary w-full py-4 text-base">
            จองคิวเลย
          </Link>
          <Link href="/about" className="btn-ghost w-full">
            เกี่ยวกับเรา · ประวัติร้าน
          </Link>
        </div>
      </section>

      <section className="mt-12 grid gap-3">
        {[
          { icon: Sparkles, title: 'ราคาโปร่งใส', desc: 'เห็นราคาและระยะเวลาทุกบริการก่อนจอง' },
          { icon: CalendarHeart, title: 'เวลาว่างแบบเรียลไทม์', desc: 'แสดงเฉพาะช่วงเวลาที่จองได้จริง ไม่มีจองซ้อน' },
          { icon: Wallet, title: 'ชำระที่หน้าร้าน', desc: 'จ่ายตามยอดที่จองเมื่อมาถึงร้าน ไม่ต้องโอนล่วงหน้า' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card flex items-start gap-4 p-4">
            <div className="rounded-full bg-cream p-2.5 text-champagne-dark">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-medium text-ink">{title}</h3>
              <p className="text-sm text-ink-muted">{desc}</p>
            </div>
          </div>
        ))}
      </section>

      <footer className="mt-auto pt-12 text-center text-xs text-ink-muted">
        © {new Date().getFullYear()} The Queen Salon and Spa
      </footer>
    </main>
  )
}
