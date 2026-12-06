'use client'
import { useEffect, useState } from 'react'

export interface LiffState {
  ready: boolean
  inClient: boolean
  userId: string | null
  displayName: string | null
  error: string | null
}

/**
 * Initializes LINE LIFF when NEXT_PUBLIC_LIFF_ID is set.
 * - Inside the LINE app: auto-login, returns profile (userId, displayName).
 * - In an external browser: does not force login (web users can book normally).
 */
export function useLiff(): LiffState {
  const [state, setState] = useState<LiffState>({
    ready: false,
    inClient: false,
    userId: null,
    displayName: null,
    error: null,
  })

  useEffect(() => {
    const liffId = process.env.NEXT_PUBLIC_LIFF_ID
    if (!liffId) {
      setState((s) => ({ ...s, ready: true }))
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const liff = (await import('@line/liff')).default
        await liff.init({ liffId })
        const inClient = liff.isInClient()
        if (inClient && !liff.isLoggedIn()) {
          liff.login({ redirectUri: window.location.href })
          return
        }
        let userId: string | null = null
        let displayName: string | null = null
        if (liff.isLoggedIn()) {
          const profile = await liff.getProfile()
          userId = profile.userId
          displayName = profile.displayName
        }
        if (!cancelled) setState({ ready: true, inClient, userId, displayName, error: null })
      } catch (e) {
        if (!cancelled) setState((s) => ({ ...s, ready: true, error: (e as Error).message }))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return state
}

/** Close the LIFF window if we are inside LINE. */
export async function closeLiffWindow() {
  try {
    const liff = (await import('@line/liff')).default
    if (liff.isInClient()) liff.closeWindow()
  } catch {
    /* noop */
  }
}
