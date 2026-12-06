import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getAvailability } from '@/lib/availability'

export const dynamic = 'force-dynamic'

const querySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  duration: z.coerce.number().int().min(5).max(720),
})

export async function GET(req: NextRequest) {
  const parsed = querySchema.safeParse({
    date: req.nextUrl.searchParams.get('date'),
    duration: req.nextUrl.searchParams.get('duration'),
  })
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid query' }, { status: 400 })
  }
  try {
    const result = await getAvailability(parsed.data.date, parsed.data.duration)
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
