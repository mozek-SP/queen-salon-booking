'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'
import { CalendarDays, ExternalLink, LogOut, Menu, Scissors, Settings, X } from 'lucide-react'
import { signOutAction } from '@/app/admin/actions'

const NAV_ITEMS = [
  { href: '/admin', label: 'รายการจอง', icon: CalendarDays, exact: true },
  { href: '/admin/services', label: 'บริการและราคา', icon: Scissors, exact: false },
  { href: '/admin/settings', label: 'ตั้งค่าร้าน', icon: Settings, exact: false },
]

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const isActive = (href: string, exact: boolean) => (exact ? pathname === href : pathname.startsWith(href))

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-champagne-light/60 px-5 py-5">
        <Link href="/admin" onClick={() => setDrawerOpen(false)} className="block">
          <span className="block font-serif text-xl leading-none text-ink">
            The <span className="italic text-champagne-dark">Queen</span>
          </span>
          <span className="mt-1 block text-[10px] uppercase tracking-[0.28em] text-ink-muted">Admin Console</span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-cream lg:hidden"
          aria-label="ปิดเมนู"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
          const active = isActive(href, exact)
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setDrawerOpen(false)}
              className={clsx(
                'flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                active ? 'bg-ink text-ivory shadow-luxe' : 'text-ink-soft hover:bg-cream hover:text-ink',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </Link>
          )
        })}

        <div className="pt-4">
          <Link
            href="/book"
            target="_blank"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-[44px] items-center gap-3 rounded-xl border border-champagne-light/70 px-3.5 py-2.5 text-sm text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-champagne-dark" />
            <span>เปิดหน้าจองลูกค้า</span>
          </Link>
        </div>
      </nav>

      <div className="border-t border-champagne-light/60 p-4">
        <p className="truncate text-xs text-ink-muted" title={email}>
          {email}
        </p>
        <form action={signOutAction} className="mt-3">
          <button type="submit" className="btn-ghost w-full justify-center py-2 text-xs">
            <LogOut className="h-4 w-4" />
            ออกจากระบบ
          </button>
        </form>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-[100dvh] bg-ivory">
      {/* Desktop Persistent Sidebar (>= 1024px) */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-[100dvh] lg:w-64 lg:shrink-0 lg:border-r lg:border-champagne-light/60 lg:bg-white/90">
        {sidebarContent}
      </aside>

      {/* Mobile & Tablet Drawer (< 1024px) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="ปิดเมนู"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile & Tablet Top Bar (< 1024px) */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-champagne-light/60 bg-white/95 px-4 py-2.5 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink hover:bg-cream"
            aria-label="เปิดเมนู"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/admin" className="font-serif text-lg text-ink">
            The <span className="italic text-champagne-dark">Queen</span>{' '}
            <span className="font-sans text-xs text-ink-muted">Admin</span>
          </Link>
          <div className="w-11" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  )
}
