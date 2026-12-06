import { BrandHeader } from '@/components/BrandHeader'

export default function BookLoading() {
  return (
    <main className="mx-auto min-h-[100dvh] max-w-6xl px-4 lg:px-6">
      <BrandHeader compact />
      <div className="animate-pulse lg:grid lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 w-24 rounded-full bg-champagne-light/40" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="card h-28 bg-white/60" />
            ))}
          </div>
        </div>
        <div className="hidden lg:col-span-4 lg:block">
          <div className="card h-72 bg-white/60" />
        </div>
      </div>
    </main>
  )
}
