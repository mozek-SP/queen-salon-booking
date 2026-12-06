'use client'
import { useLiff, closeLiffWindow } from '@/lib/liff'

export function CloseLiffButton() {
  const { inClient } = useLiff()
  if (!inClient) return null
  return (
    <button onClick={closeLiffWindow} className="btn-primary w-full">
      กลับไปที่ LINE
    </button>
  )
}
