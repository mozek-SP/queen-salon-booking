import { BrandHeader } from '@/components/BrandHeader'

export default function BookLoading() {
  return (
    <main className="mx-auto max-w-lg px-5">
      <BrandHeader compact />
      <div className="animate-pulse space-y-3 pt-4">
        <div className="h-7 w-32 rounded-lg bg-champagne-light/40" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card h-20 bg-white/60" />
        ))}
      </div>
    </main>
  )
}
