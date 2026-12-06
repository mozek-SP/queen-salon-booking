import { getAdminUser } from '@/lib/supabase/server'
import { AdminShell } from '@/components/admin/AdminShell'
import { signOutAction } from '../actions'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser()

  if (!user) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-sm flex-col items-center justify-center px-5 text-center">
        <p className="font-serif text-xl">ไม่มีสิทธิ์เข้าถึง</p>
        <p className="mt-2 text-sm text-ink-muted">บัญชีนี้ยังไม่ได้ถูกเพิ่มในตาราง admin_users</p>
        <form action={signOutAction} className="mt-6">
          <button className="btn-ghost">ออกจากระบบ</button>
        </form>
      </main>
    )
  }

  return <AdminShell email={user.email ?? 'Admin'}>{children}</AdminShell>
}
