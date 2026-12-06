'use client'
import { useRouter } from 'next/navigation'

export function AdminDatePicker({ date }: { date: string }) {
  const router = useRouter()
  return (
    <input
      type="date"
      value={date}
      onChange={(e) => e.target.value && router.push(`/admin?date=${e.target.value}`)}
      className="input w-auto py-2"
    />
  )
}
