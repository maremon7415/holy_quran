import { NextResponse } from 'next/server'
import { accountsEnabled } from '@/lib/auth-env'
import { appUserFromRequest } from '@/lib/app-auth-server'
import { checkRateLimit, tooManyRequests } from '@/lib/api/ratelimit'

export const dynamic = 'force-dynamic'
const noStore = { 'Cache-Control': 'no-store' }

/** Mobile app: who does this token belong to? 401 when the token is invalid, expired or revoked. */
export async function GET(req: Request) {
  if (!accountsEnabled()) return NextResponse.json({ error: 'accounts_disabled' }, { status: 503, headers: noStore })
  const limited = checkRateLimit(req)
  if (!limited.ok) return tooManyRequests(limited)
  try {
    const user = await appUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: noStore })
    return NextResponse.json({ user }, { headers: noStore })
  } catch (e) {
    console.error('[app/me]', e)
    return NextResponse.json({ error: 'server_error' }, { status: 500, headers: noStore })
  }
}
