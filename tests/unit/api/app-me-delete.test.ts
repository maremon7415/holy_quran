import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  appUser: null as null | { id: string },
  session: null as null | { user: { id: string } },
  syncDelete: vi.fn(async (_q: unknown) => ({})),
  userDelete: vi.fn(async (_q: unknown) => ({})),
}))

// next-auth's ESM build can't be loaded by vitest; everything the route touches is stubbed
vi.mock('@/auth', () => ({ auth: async () => h.session }))
vi.mock('@/lib/auth-env', () => ({ accountsEnabled: () => true, authSecret: () => 'test-secret' }))
vi.mock('@/lib/app-auth-server', () => ({ appUserFromRequest: async () => h.appUser }))
vi.mock('@/lib/db', () => ({ connectDB: async () => ({}) }))
vi.mock('@/lib/api/ratelimit', () => ({ checkRateLimit: () => ({ ok: true }), tooManyRequests: () => new Response(null, { status: 429 }) }))
vi.mock('@/models/SyncState', () => ({ default: { deleteOne: (q: unknown) => h.syncDelete(q) } }))
vi.mock('@/models/User', () => ({ default: { deleteOne: (q: unknown) => h.userDelete(q) } }))

import { DELETE } from '@/app/api/app/me/route'

const del = (headers: Record<string, string> = {}) => DELETE(new Request('http://localhost/api/app/me', { method: 'DELETE', headers }))

describe('DELETE /api/app/me', () => {
  beforeEach(() => {
    h.appUser = null
    h.session = null
    h.syncDelete.mockClear()
    h.userDelete.mockClear()
  })

  it('401 without credentials and deletes nothing', async () => {
    expect((await del()).status).toBe(401)
    expect(h.userDelete).not.toHaveBeenCalled()
  })

  it('401 for an invalid app token', async () => {
    expect((await del({ authorization: 'Bearer nqa1.bad' })).status).toBe(401)
    expect(h.userDelete).not.toHaveBeenCalled()
  })

  it('204 with a valid app token: removes sync data and the user', async () => {
    h.appUser = { id: 'u1' }
    const res = await del({ authorization: 'Bearer nqa1.ok' })
    expect(res.status).toBe(204)
    expect(h.syncDelete).toHaveBeenCalledWith({ userId: 'u1' })
    expect(h.userDelete).toHaveBeenCalledWith({ _id: 'u1' })
  })

  it('ignores a cross-site cookie session (CSRF guard)', async () => {
    h.session = { user: { id: 'u2' } }
    expect((await del({ origin: 'https://evil.example' })).status).toBe(401)
    expect(h.userDelete).not.toHaveBeenCalled()
  })
})
