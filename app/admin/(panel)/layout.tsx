import Link from 'next/link'
import { getAdminUser } from '@/lib/supabase/server'
import { signOutAction } from '../actions'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser()

  if (!user) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-5 text-center">
        <p className="font-serif text-xl">ไม่มีสิทธิ์เข้าถึง</p>
        <p className="mt-2 text-sm text-ink-muted">บัญชีนี้ยังไม่ได้ถูกเพิ่มในตาราง admin_users</p>
        <form action={signOutAction} className="mt-6">
          <button className="btn-ghost">ออกจากระบบ</button>
        </form>
      </main>
    )
  }

  return (
    <div className="min-h-dvh bg-ivory">
      <header className="sticky top-0 z-20 border-b border-champagne-light/60 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3">
          <Link href="/admin" className="font-serif text-lg">
            The <span className="italic text-champagne-dark">Queen</span> <span className="text-xs text-ink-muted">Admin</span>
          </Link>
          <nav className="flex gap-4 text-sm text-ink-soft">
            <Link href="/admin" className="hover:text-ink">การจอง</Link>
            <Link href="/admin/services" className="hover:text-ink">บริการ</Link>
            <Link href="/admin/settings" className="hover:text-ink">ตั้งค่าร้าน</Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-xs text-ink-muted">
            <span className="hidden sm:inline">{user.email}</span>
            <form action={signOutAction}>
              <button className="btn-ghost px-3 py-1.5 text-xs">ออกจากระบบ</button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-6">{children}</div>
    </div>
  )
}
