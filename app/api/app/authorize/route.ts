import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { accountsEnabled, authSecret } from '@/lib/auth-env'
import { isAllowedAppRedirect, isValidChallenge, signAppCode } from '@/lib/app-auth'

export const dynamic = 'force-dynamic'

/**
 * The "Continue to the app" button on /auth/app posts here. Issues a one-time code for the signed-in user and sends
 * the browser to the app. Same-origin form posts only (the session cookie is SameSite=Lax, and Origin is checked).
 */
export async function POST(req: Request) {
  const secret = authSecret()
  if (!accountsEnabled() || !secret) return NextResponse.json({ error: 'accounts_disabled' }, { status: 503 })
  const origin = req.headers.get('origin')
  const self = new URL(req.url)
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? self.host
  if (!origin || new URL(origin).host !== host) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const form = await req.formData().catch(() => null)
  const redirectUri = form?.get('redirect_uri')
  const state = form?.get('state')
  const challenge = form?.get('code_challenge')
  if (!isAllowedAppRedirect(redirectUri) || !isValidChallenge(challenge) || typeof state !== 'string' || state.length > 256) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const code = signAppCode({ userId, challenge, redirectUri }, secret)
  const to = new URL(redirectUri)
  to.searchParams.set('code', code)
  to.searchParams.set('state', state)
  return new Response(null, { status: 303, headers: { Location: to.toString(), 'Cache-Control': 'no-store' } })
}
