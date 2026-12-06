import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-5 text-center">
      <p className="font-serif text-5xl text-champagne-dark">404</p>
      <p className="mt-2 text-sm text-ink-soft">ไม่พบหน้าที่คุณต้องการ</p>
      <Link href="/" className="btn-ghost mt-6">
        กลับหน้าแรก
      </Link>
    </main>
  )
}
