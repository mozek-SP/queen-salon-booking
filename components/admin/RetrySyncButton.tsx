'use client'
import { useState, useTransition } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { retryAllSyncsAction } from '@/app/admin/actions'

export function RetrySyncButton() {
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)
  return (
    <div className="flex items-center gap-2">
      {msg && <span className="text-[11px] text-ink-muted">{msg}</span>}
      <button
        className="btn-ghost px-3 py-1.5 text-xs"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await retryAllSyncsAction()
            setMsg(`ลองใหม่ ${r.processed} รายการ, ล้มเหลว ${r.failed}`)
          })
        }
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
        Sync ใหม่
      </button>
    </div>
  )
}
