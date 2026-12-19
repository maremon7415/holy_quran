import { NextResponse } from 'next/server'
import { accountsEnabled, authSecret } from '@/lib/auth-env'
import { redeemAppCode, signAppToken } from '@/lib/app-auth'
import { checkRateLimit, tooManyRequests } from '@/lib/api/ratelimit'
import { connectDB } from '@/lib/db'
import User from '@/models/User'

export const dynamic = 'force-dynamic'
const noStore = { 'Cache-Control': 'no-store' }

/** Mobile app: exchange a one-time code (+ PKCE verifier) for an app token. See lib/app-auth.ts. */
export async function POST(req: Request) {
  const limited = checkRateLimit(req)
  if (!limited.ok) return tooManyRequests(limited)
  const secret = authSecret()
  if (!accountsEnabled() || !secret) return NextResponse.json({ error: 'accounts_disabled' }, { status: 503, headers: noStore })
  let body: { code?: unknown; code_verifier?: unknown; redirect_uri?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400, headers: noStore })
  }
  const check = redeemAppCode(body.code, body.code_verifier, body.redirect_uri, secret)
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400, headers: noStore })
  try {
    await connectDB()
    const u = await User.findById(check.userId)
    if (!u) return NextResponse.json({ error: 'invalid_grant' }, { status: 400, headers: noStore })
    const { token, expiresAt } = signAppToken(u._id.toString(), u.appTokenVersion ?? 0, secret)
    return NextResponse.json(
      { token, token_type: 'Bearer', expires_at: new Date(expiresAt).toISOString(), user: { id: u._id.toString(), name: u.name ?? null, email: u.email ?? null, image: u.image ?? null } },
      { headers: noStore },
    )
  } catch (e) {
    console.error('[app/token]', e)
    return NextResponse.json({ error: 'server_error' }, { status: 500, headers: noStore })
  }
}
