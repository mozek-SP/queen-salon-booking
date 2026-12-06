import 'server-only'
import { google } from 'googleapis'

let cachedAuth: InstanceType<typeof google.auth.JWT> | null = null

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY)
}

export function getGoogleAuth() {
  if (cachedAuth) return cachedAuth
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  if (!email || !key) throw new Error('Google service account is not configured')
  cachedAuth = new google.auth.JWT({
    email,
    key,
    scopes: ['https://www.googleapis.com/auth/calendar', 'https://www.googleapis.com/auth/spreadsheets'],
  })
  return cachedAuth
}

/** Reject if a promise takes longer than `ms` — keeps slow Google calls from hanging the sync. */
export function withTimeout<T>(p: Promise<T>, ms = 10000, label = 'Google API'): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    p.then(
      (v) => {
        clearTimeout(t)
        resolve(v)
      },
      (e) => {
        clearTimeout(t)
        reject(e)
      },
    )
  })
}
