import { NextResponse, type NextRequest } from 'next/server'
import { retryPendingSyncs } from '@/lib/sync'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Vercel Cron → retries Google Calendar/Sheets syncs that failed or are pending. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const results = await retryPendingSyncs()
    return NextResponse.json({ processed: results.length, results })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
