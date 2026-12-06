import Link from 'next/link'
import { Clock, Mail, MapPin, Phone, Quote, Sparkles, Star, HeartHandshake, ScanSearch } from 'lucide-react'
import { BrandHeader } from '@/components/BrandHeader'

export const metadata = {
  title: 'เกี่ยวกับเรา | The Queen Salon and Spa',
  description: 'เรื่องราวและปรัชญาของ The Queen Salon & Spa ทองหล่อ โอเอซิสแห่งการฟื้นฟูและดูแลความงามระดับพรีเมียม',
}

const PILLARS = [
  {
    icon: Sparkles,
    title: 'Head & Hair Spa ซิกเนเจอร์',
    desc: 'โปรแกรมสปาศีรษะและเส้นผม 10–20 ขั้นตอน ผสานการนวดกดจุด อโรมาเธอราพี และการกัวซาเพื่อการผ่อนคลายอย่างล้ำลึก',
  },
  {
    icon: ScanSearch,
    title: 'วิเคราะห์เส้นผมและหนังศีรษะ',
    desc: 'ตรวจประเมินสภาพหนังศีรษะและเส้นผมอย่างละเอียดก่อนเริ่มบริการ เพื่อเลือกทรีทเมนต์ที่ตรงจุดที่สุดสำหรับคุณ',
  },
  {
    icon: HeartHandshake,
    title: 'ผลิตภัณฑ์พรีเมียมระดับโลก',
    desc: 'คัดสรรผลิตภัณฑ์ดูแลเส้นผมและหนังศีรษะชั้นนำ อาทิ Milbon, Davines, ATS และ Olaplex เพื่อผลลัพธ์ที่อ่อนโยนและยั่งยืน',
  },
]

const REVIEWS = [
  {
    author: 'onarri on',
    text: 'ร้านบริการดีมากค่ะ ทำสีถูกใจสุดๆ กลับมาซ้ำแน่นอนค่า',
  },
  {
    author: 'Léa Uggeri',
    text: 'Excellent head spa! The products smell wonderful, the massages are very pleasant! The final blow-dry is magnificent!',
  },
  {
    author: 'Ryan Gorman',
    text: 'Very beautiful place, amazing and nice staff, very clean, and they did a comprehensive & thorough diagnosis of our hair.',
  },
]

export default function AboutPage() {
  return (
    <main className="mx-auto min-h-[100dvh] max-w-5xl px-4 pb-16 sm:px-6">
      <BrandHeader compact showNav />

      {/* Hero Section */}
      <section className="animate-fade-up py-8 text-center sm:py-12">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-champagne-dark">
          About Us · Thonglor, Bangkok
        </p>
        <h1 className="mt-3 font-serif text-3xl leading-tight text-ink sm:text-5xl">
          Finding Inspiration
          <br />
          <span className="italic text-champagne-dark">in Every Turn</span>
        </h1>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-champagne/40 bg-white/80 px-4 py-1.5 text-xs font-medium text-ink shadow-sm">
          <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
          <span>4.9 / 5</span>
          <span className="text-ink-muted">· รีวิวจากลูกค้าบน Google</span>
        </div>

        <div className="gold-divider my-7" />

        <div className="mx-auto max-w-2xl space-y-4 text-sm leading-relaxed text-ink-soft sm:text-base">
          <p>
            ยินดีต้อนรับสู่ <strong className="font-medium text-ink">The Queen Salon &amp; Spa</strong>{' '}
            เราคือผู้เชี่ยวชาญด้านบริการ Salon &amp; Spa สไตล์พรีเมียม
            โดยหัวใจสำคัญของเราคือการเลือกใช้ผลิตภัณฑ์ระดับพรีเมียม และมอบการบริการที่ใส่ใจในทุกรายละเอียดดุจ{' '}
            <span className="font-medium text-champagne-dark">Queen</span>
          </p>
          <p>
            ซาลอนของเราเปรียบเสมือนโอเอซิสแห่งการฟื้นฟู ที่ตั้งใจรังสรรค์มาเพื่อดึงความงามตามธรรมชาติของคุณให้โดดเด่น
            พร้อมดูแลสุขภาพกายและใจให้ได้รับการพักผ่อนอย่างเต็มที่ สัมผัสการผสมผสานที่ลงตัวระหว่างความหรูหราและพลังจากธรรมชาติได้ที่นี่
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/book" className="btn-primary w-full sm:w-auto sm:min-w-[200px]">
            จองคิวออนไลน์
          </Link>
          <a href="#contact" className="btn-ghost w-full sm:w-auto">
            ดูที่ตั้งและเวลาทำการ
          </a>
        </div>
      </section>

      {/* Founder's Story */}
      <section className="card animate-fade-up relative overflow-hidden p-6 sm:p-10">
        <Quote className="mb-4 h-8 w-8 text-champagne/60" strokeWidth={1.5} />
        <div className="space-y-4 text-sm leading-relaxed text-ink-soft sm:text-base">
          <p>
            &ldquo;ฉันมีความหลงใหลในการดูแลตัวเอง หลังจากที่ได้คลุกคลีและสั่งสมประสบการณ์ในด้านการทำสปาและซาลอนมานานหลายปี
            ฉันจึงตระหนักถึงความฝันที่อยากจะสร้างพื้นที่ที่เป็นมากกว่าแค่การเสริมสวย
            แต่เป็นพื้นที่ที่ช่วยผ่อนคลายจิตใจไปพร้อมกัน
          </p>
          <p>
            พันธกิจของฉันคือการสร้าง <strong className="font-medium text-ink">&ldquo;Sanctuary&rdquo;</strong>{' '}
            ที่คุณจะได้รับการปรนนิบัติอย่างเลอค่า ดุจเป็น{' '}
            <strong className="font-medium text-champagne-dark">&ldquo;Queen&rdquo;</strong> รู้สึกถึงการได้รับเกียรติ
            และกลับออกไปพร้อมความมั่นใจ ไม่ว่าคุณจะมาหาเราเพื่อทำผม ทำสปา หรือเพียงต้องการช่วงเวลาสั้นๆ เพื่อผ่อนคลาย
          </p>
          <p>
            ฉันปรารถนาให้ทุกประสบการณ์ของคุณที่ The Queen Salon &amp; Spa เป็นความทรงจำที่น่าประทับใจที่สุด&rdquo;
          </p>
        </div>
        <p className="mt-6 font-serif text-sm italic tracking-wide text-champagne-dark">
          — Founder of The Queen Salon &amp; Spa
        </p>
      </section>

      {/* 3 Pillars */}
      <section className="mt-10">
        <h2 className="mb-5 text-center font-serif text-2xl text-ink sm:text-3xl">ความใส่ใจในทุกขั้นตอน</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PILLARS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-5 sm:p-6">
              <div className="inline-flex rounded-full bg-cream p-3 text-champagne-dark">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-medium text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Google Reviews */}
      <section className="mt-12">
        <div className="mb-5 flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-champagne-dark">Testimonials</p>
            <h2 className="font-serif text-2xl text-ink sm:text-3xl">เสียงตอบรับจากลูกค้า</h2>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-1.5 text-xs font-medium text-ink-soft">
            <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
            <span>4.9 คะแนนเฉลี่ยบน Google</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {REVIEWS.map((r) => (
            <div key={r.author} className="card flex flex-col justify-between p-5">
              <div>
                <div className="mb-3 flex gap-0.5 text-champagne">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-ink-soft">&ldquo;{r.text}&rdquo;</p>
              </div>
              <p className="mt-4 text-xs font-medium text-ink-muted">— {r.author}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Location & Contact */}
      <section id="contact" className="card mt-12 p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
          <div className="space-y-4 md:col-span-7">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-champagne-dark">Visit Us</p>
              <h2 className="mt-1 font-serif text-2xl text-ink">The Queen Salon &amp; Spa</h2>
            </div>

            <ul className="space-y-3 text-sm text-ink-soft">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-champagne-dark" />
                <span>916/1 ทองหล่อ (ซอยสุขุมวิท 55) แขวงคลองตันเหนือ เขตวัฒนา กรุงเทพฯ 10110</span>
              </li>
              <li className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-champagne-dark" />
                <span>เปิดบริการทุกวัน จันทร์ – อาทิตย์ · 10:00 – 20:00 น.</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-champagne-dark" />
                <a href="tel:+66889328969" className="font-medium text-ink underline-offset-2 hover:underline">
                  +66 88 932 8969
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-champagne-dark" />
                <a
                  href="mailto:thequeensalonandspa@gmail.com"
                  className="text-ink-soft underline-offset-2 hover:text-ink hover:underline"
                >
                  thequeensalonandspa@gmail.com
                </a>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3 md:col-span-5">
            <Link href="/book" className="btn-primary w-full">
              จองคิวออนไลน์
            </Link>
            <a
              href="https://maps.google.com/?q=The+Queen+Salon+and+Spa+916/1+Thong+Lo+Bangkok"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost w-full"
            >
              เปิดแผนที่ Google Maps
            </a>
          </div>
        </div>
      </section>

      <footer className="mt-12 text-center text-xs text-ink-muted">
        © {new Date().getFullYear()} The Queen Salon and Spa · Thonglor, Bangkok
      </footer>
    </main>
  )
}
