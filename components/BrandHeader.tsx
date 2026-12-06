import Link from 'next/link'

export function BrandHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className={compact ? 'py-4 text-center' : 'pt-10 text-center'}>
      <Link href="/" className="inline-block">
        <span className="block font-serif text-2xl tracking-wide text-ink">
          The <span className="italic text-champagne-dark">Queen</span>
        </span>
        <span className="block text-[10px] uppercase tracking-[0.35em] text-ink-muted">Salon &amp; Spa</span>
      </Link>
    </header>
  )
}
