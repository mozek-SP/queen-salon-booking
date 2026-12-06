import Link from 'next/link'

export function BrandHeader({ compact = false, showNav = false }: { compact?: boolean; showNav?: boolean }) {
  return (
    <header className={compact ? 'py-4' : 'pt-8'}>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
        <Link href="/" className={showNav ? 'text-center sm:text-left' : 'mx-auto text-center'}>
          <span className="block font-serif text-2xl tracking-wide text-ink">
            The <span className="italic text-champagne-dark">Queen</span>
          </span>
          <span className="block text-[10px] uppercase tracking-[0.35em] text-ink-muted">Salon &amp; Spa</span>
        </Link>

        {showNav && (
          <nav className="flex items-center gap-2 text-sm">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-ink-soft transition hover:bg-cream hover:text-ink"
            >
              หน้าแรก
            </Link>
            <Link
              href="/about"
              className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-ink-soft transition hover:bg-cream hover:text-ink"
            >
              เกี่ยวกับเรา
            </Link>
            <Link href="/book" className="btn-primary px-5 py-2 text-xs">
              จองคิว
            </Link>
          </nav>
        )}
      </div>
    </header>
  )
}
