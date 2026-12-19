import { beforeEach, describe, expect, it } from 'vitest'
import { _resetAppCodes, APP_CODE_TTL_MS, bearerToken, isAllowedAppRedirect, isValidChallenge, pkceChallenge, redeemAppCode, signAppCode, signAppToken, verifyAppToken } from '@/lib/app-auth'

const secret = 'test-secret-0123456789'
const verifier = 'v'.repeat(20) + 'A-._~0123456789abcdefghijklmn'
const challenge = pkceChallenge(verifier)
const ru = 'noorquran://auth'

describe('mobile app auth', () => {
  beforeEach(() => _resetAppCodes())

  it('redirect allowlist: app scheme and Expo dev URLs only', () => {
    expect(isAllowedAppRedirect('noorquran://auth')).toBe(true)
    expect(isAllowedAppRedirect('exp://192.168.1.5:8081/--/auth')).toBe(true)
    expect(isAllowedAppRedirect('https://evil.example/cb')).toBe(false)
    expect(isAllowedAppRedirect('http://localhost/cb')).toBe(false)
    expect(isAllowedAppRedirect('javascript:alert(1)')).toBe(false)
    expect(isAllowedAppRedirect('noorquran://user:pw@x')).toBe(false)
    expect(isAllowedAppRedirect(42)).toBe(false)
  })

  it('PKCE challenge shape', () => {
    expect(isValidChallenge(challenge)).toBe(true)
    expect(isValidChallenge('short')).toBe(false)
  })

  it('code round-trip with the right verifier, once', () => {
    const code = signAppCode({ userId: 'u1', challenge, redirectUri: ru }, secret)
    expect(redeemAppCode(code, verifier, ru, secret)).toEqual({ ok: true, userId: 'u1' })
    expect(redeemAppCode(code, verifier, ru, secret)).toEqual({ ok: false, error: 'used' })
  })

  it('rejects wrong verifier, wrong redirect, tampering, expiry, other secret', () => {
    const code = signAppCode({ userId: 'u1', challenge, redirectUri: ru }, secret)
    expect(redeemAppCode(code, 'x'.repeat(43), ru, secret)).toEqual({ ok: false, error: 'pkce_mismatch' })
    expect(redeemAppCode(code, verifier, 'exp://other/--/auth', secret)).toEqual({ ok: false, error: 'redirect_mismatch' })
    const [body, sig] = code.split('.')
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), uid: 'admin' })).toString('base64url')
    expect(redeemAppCode(`${forged}.${sig}`, verifier, ru, secret).ok).toBe(false)
    expect(redeemAppCode(code, verifier, ru, 'another-secret-xxxxxxxx').ok).toBe(false)
    const old = signAppCode({ userId: 'u1', challenge, redirectUri: ru }, secret, Date.now() - APP_CODE_TTL_MS - 1000)
    expect(redeemAppCode(old, verifier, ru, secret)).toEqual({ ok: false, error: 'expired' })
    expect(redeemAppCode('garbage', verifier, ru, secret).ok).toBe(false)
    expect(redeemAppCode(code, 'short', ru, secret).ok).toBe(false)
  })

  it('app tokens: verify, expiry, tampering', () => {
    const { token } = signAppToken('u1', 3, secret)
    expect(verifyAppToken(token, secret)).toMatchObject({ uid: 'u1', tv: 3 })
    expect(verifyAppToken(token, 'another-secret-xxxxxxxx')).toBeNull()
    expect(verifyAppToken(token.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), secret)).toBeNull()
    const { token: old } = signAppToken('u1', 0, secret, Date.now() - 200 * 864e5)
    expect(verifyAppToken(old, secret)).toBeNull()
    expect(verifyAppToken('nqa1.x', secret)).toBeNull()
  })

  it('reads Bearer tokens', () => {
    expect(bearerToken(new Request('http://x', { headers: { authorization: 'Bearer nqa1.a.b' } }))).toBe('nqa1.a.b')
    expect(bearerToken(new Request('http://x'))).toBeNull()
  })
})
