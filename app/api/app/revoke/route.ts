import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { accountsEnabled } from '@/lib/auth-env'
import { appUserFromRequest } from '@/lib/app-auth-server'
import { bearerToken, isSameOrigin } from '@/lib/app-auth'
import { connectDB } from '@/lib/db'
import User from '@/models/User'

export const dynamic = 'force-dynamic'
const noStore = { 'Cache-Control': 'no-store' }

/** "Sign out of all apps": invalidates every mobile-app token of the caller (app token or website session). */
export async function POST(req: Request) {
  if (!accountsEnabled()) return NextResponse.json({ error: 'accounts_disabled' }, { status: 503, headers: noStore })
  try {
    // app token, or the website session — the cookie path only from the site itself (CSRF guard)
    const id = bearerToken(req) ? (await appUserFromRequest(req))?.id : isSameOrigin(req) ? (await auth())?.user?.id : undefined
    if (!id) return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: noStore })
    await connectDB()
    await User.updateOne({ _id: id }, { $inc: { appTokenVersion: 1 } })
    return NextResponse.json({ ok: true }, { headers: noStore })
  } catch (e) {
    console.error('[app/revoke]', e)
    return NextResponse.json({ error: 'server_error' }, { status: 500, headers: noStore })
  }
}
