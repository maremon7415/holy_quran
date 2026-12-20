import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { accountsEnabled } from '@/lib/auth-env'
import { appUserFromRequest } from '@/lib/app-auth-server'
import { bearerToken, isSameOrigin } from '@/lib/app-auth'
import { connectDB } from '@/lib/db'
import { checkRateLimit, tooManyRequests } from '@/lib/api/ratelimit'
import SyncState from '@/models/SyncState'
import User from '@/models/User'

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

/**
 * Delete the account (App Store 5.1.1(v)): removes the user and all synced data, then 204. Callers: the mobile app
 * (Bearer app token) or the website session (cookie, same-origin only — CSRF guard). App tokens carry the user's token
 * version, so deleting the user document invalidates them; website sessions (stateless JWTs) are cut off by the
 * user-exists check in auth.ts's session callback.
 */
export async function DELETE(req: Request) {
  if (!accountsEnabled()) return NextResponse.json({ error: 'accounts_disabled' }, { status: 503, headers: noStore })
  const limited = checkRateLimit(req)
  if (!limited.ok) return tooManyRequests(limited)
  try {
    const id = bearerToken(req) ? (await appUserFromRequest(req))?.id : isSameOrigin(req) ? (await auth())?.user?.id : undefined
    if (!id) return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: noStore })
    await connectDB()
    await SyncState.deleteOne({ userId: id })
    await User.deleteOne({ _id: id })
    return new Response(null, { status: 204, headers: noStore })
  } catch (e) {
    console.error('[app/me DELETE]', e)
    return NextResponse.json({ error: 'server_error' }, { status: 500, headers: noStore })
  }
}
