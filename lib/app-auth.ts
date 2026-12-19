import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Sign-in for the Noor Quran mobile app (OAuth-style authorization code + PKCE, no third-party SDK).
 *
 *  1. The app opens /auth/app?redirect_uri=noorquran://auth&state=…&code_challenge=… in an auth browser session
 *     (ASWebAuthenticationSession / Custom Tabs).
 *  2. The user signs in on the website as usual (password or Google), then confirms "Continue to the app".
 *  3. The page redirects to redirect_uri?code=…&state=… with a short-lived, single-use code bound to the challenge.
 *  4. The app POSTs code + code_verifier to /api/app/token and receives an app token (Bearer) for /api/sync.
 *
 * Codes and tokens are HMAC-signed with the auth secret (stateless). Codes live 2 minutes and are single-use per
 * server instance; the PKCE verifier means an intercepted code is useless to anyone but the app that started the flow.
 * App tokens carry the user's `appTokenVersion`: "Sign out all apps" bumps it and every older token stops working.
 */

export const APP_CODE_TTL_MS = 2 * 60_000
export const APP_TOKEN_TTL_MS = 180 * 24 * 60 * 60_000
const TOKEN_PREFIX = 'nqa1'

const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64url')
const unb64 = (s: string) => Buffer.from(s, 'base64url').toString('utf8')
const mac = (purpose: string, payload: string, secret: string) => createHmac('sha256', secret).update(`${purpose}:${payload}`).digest('base64url')

function safeEq(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** PKCE S256: base64url(sha256(verifier)) */
export const pkceChallenge = (verifier: string) => createHash('sha256').update(verifier).digest('base64url')

/** RFC 7636: 43–128 chars of [A-Z a-z 0-9 - . _ ~] */
export const isValidVerifier = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9\-._~]{43,128}$/.test(v)
export const isValidChallenge = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9\-_]{43}$/.test(v)

/** Expo Go / dev-client redirects (exp://<any host>) are only for development: in production any host could be named. */
export const devRedirectsAllowed = () => process.env.NODE_ENV !== 'production' || process.env.APP_AUTH_ALLOW_DEV_REDIRECTS === '1'

/**
 * Where a code may be sent. Production: exactly the app's own `noorquran://auth`. Development (or the explicit
 * APP_AUTH_ALLOW_DEV_REDIRECTS=1 opt-in): also Expo Go / dev-client URLs. Never http(s): a web page can't receive a
 * code for someone else's account, and an `exp://attacker-host` link can't either.
 */
export function isAllowedAppRedirect(raw: unknown, allowDev = devRedirectsAllowed()): raw is string {
  if (typeof raw !== 'string' || raw.length > 512) return false
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return false
  }
  if (u.username || u.password) return false
  if (u.protocol === 'noorquran:') return u.host === 'auth' && u.pathname.replace(/^\/+/, '') === '' && !u.hash
  if (allowDev && (u.protocol === 'exp:' || u.protocol === 'exp+noor-quran:')) return true
  return false
}

// ---------- one-time code ----------
interface CodePayload {
  uid: string
  ch: string
  ru: string
  exp: number
  n: string
}

const usedCodes = new Map<string, number>() // nonce → expiry

export function signAppCode(input: { userId: string; challenge: string; redirectUri: string }, secret: string, now = Date.now()): string {
  const p: CodePayload = { uid: input.userId, ch: input.challenge, ru: input.redirectUri, exp: now + APP_CODE_TTL_MS, n: randomBytes(12).toString('base64url') }
  const body = b64(JSON.stringify(p))
  return `${body}.${mac('app-code', body, secret)}`
}

export type CodeCheck = { ok: true; userId: string } | { ok: false; error: 'invalid_grant' | 'expired' | 'pkce_mismatch' | 'redirect_mismatch' | 'used' }

/** Verify a code + PKCE verifier (and the redirect it was issued for). Marks the code used on success. */
export function redeemAppCode(code: unknown, verifier: unknown, redirectUri: unknown, secret: string, now = Date.now()): CodeCheck {
  if (typeof code !== 'string' || code.length > 2048 || !isValidVerifier(verifier)) return { ok: false, error: 'invalid_grant' }
  const [body, sig, extra] = code.split('.')
  if (!body || !sig || extra !== undefined || !safeEq(sig, mac('app-code', body, secret))) return { ok: false, error: 'invalid_grant' }
  let p: CodePayload
  try {
    p = JSON.parse(unb64(body)) as CodePayload
  } catch {
    return { ok: false, error: 'invalid_grant' }
  }
  if (typeof p.exp !== 'number' || p.exp < now) return { ok: false, error: 'expired' }
  if (!safeEq(pkceChallenge(verifier), String(p.ch))) return { ok: false, error: 'pkce_mismatch' }
  // required (RFC 6749 §4.1.3): the code only redeems for the exact redirect it was issued to
  if (typeof redirectUri !== 'string' || redirectUri !== p.ru) return { ok: false, error: 'redirect_mismatch' }
  for (const [k, exp] of usedCodes) if (exp < now) usedCodes.delete(k)
  if (usedCodes.has(p.n)) return { ok: false, error: 'used' }
  usedCodes.set(p.n, p.exp)
  return { ok: true, userId: String(p.uid) }
}

// ---------- app token ----------
interface TokenPayload {
  uid: string
  tv: number
  iat: number
  exp: number
}

export function signAppToken(userId: string, tokenVersion: number, secret: string, now = Date.now()): { token: string; expiresAt: number } {
  const p: TokenPayload = { uid: userId, tv: tokenVersion, iat: now, exp: now + APP_TOKEN_TTL_MS }
  const body = b64(JSON.stringify(p))
  return { token: `${TOKEN_PREFIX}.${body}.${mac('app-token', body, secret)}`, expiresAt: p.exp }
}

/** Decode + check signature and expiry. The caller still compares `tv` with the user's current appTokenVersion. */
export function verifyAppToken(token: unknown, secret: string, now = Date.now()): TokenPayload | null {
  if (typeof token !== 'string' || token.length > 1024) return null
  const [prefix, body, sig, extra] = token.split('.')
  if (prefix !== TOKEN_PREFIX || !body || !sig || extra !== undefined) return null
  if (!safeEq(sig, mac('app-token', body, secret))) return null
  try {
    const p = JSON.parse(unb64(body)) as TokenPayload
    if (typeof p.uid !== 'string' || typeof p.exp !== 'number' || p.exp < now || typeof p.tv !== 'number') return null
    return p
  } catch {
    return null
  }
}

/** `Authorization: Bearer nqa1.…` → token string, else null */
export function bearerToken(req: Request): string | null {
  const h = req.headers.get('authorization')
  const m = h?.match(/^Bearer\s+(\S+)$/i)
  return m ? m[1] : null
}

/** test hook */
export function _resetAppCodes() {
  usedCodes.clear()
}

/**
 * Same-origin check for cookie-authenticated POSTs from the website (CSRF guard). Fails closed: a missing, `null` or
 * malformed Origin is rejected. Behind a proxy the first x-forwarded-host entry is the client-facing host.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return false
  let originHost: string
  try {
    originHost = new URL(origin).host
  } catch {
    return false
  }
  const fwd = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const host = fwd || req.headers.get('host') || new URL(req.url).host
  return originHost === host
}
