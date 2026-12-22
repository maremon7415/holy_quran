import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handleDelete, handleGet, handlePut } from '@/lib/sync/handlers'
import { memoryRepo } from '@/lib/sync/repo'

/** The worship stores through the real sync engine: two devices (own module graph + localStorage) and an in-memory server. */
class MemStorage {
  private m = new Map<string, string>()
  get length() {
    return this.m.size
  }
  key = (i: number) => [...this.m.keys()][i] ?? null
  getItem = (k: string) => this.m.get(k) ?? null
  setItem = (k: string, v: string) => void this.m.set(k, String(v))
  removeItem = (k: string) => void this.m.delete(k)
}

const USER = { id: 'u1', email: 'a@example.com', name: 'A' }
let repo = memoryRepo()
let puts: { stores: Record<string, { data: any }> }[] = []
let offline = false
let oldServer = false

const noop = () => {}
async function server(_url: string, init?: RequestInit) {
  if (offline) throw new Error('offline')
  const method = init?.method ?? 'GET'
  let r
  if (method === 'PUT') {
    const body = JSON.parse(String(init!.body))
    const unknown = Object.keys(body.stores).filter((k) => k.startsWith('noor-worship'))
    if (oldServer && unknown.length) return new Response(JSON.stringify({ error: 'unknown_store', keys: unknown }), { status: 400 })
    puts.push(body)
    r = await handlePut(repo, USER.id, String(init!.body))
  } else r = method === 'GET' ? await handleGet(repo, USER.id) : await handleDelete(repo, USER.id)
  return new Response(JSON.stringify(r.body), { status: r.status })
}
function globals(storage: MemStorage) {
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('window', { localStorage: storage, addEventListener: noop, removeEventListener: noop })
  vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: noop, removeEventListener: noop })
  vi.stubGlobal('navigator', { onLine: true, userAgent: 'x' })
  vi.stubGlobal('fetch', server)
}
async function device(storage = new MemStorage()) {
  globals(storage)
  vi.resetModules()
  const engine = await import('@/lib/sync/engine')
  const w = await import('@/lib/stores/worship')
  const { useDhikr } = await import('@/lib/stores/dhikr')
  const { owed } = await import('@/lib/worship/qada')
  const { decodeDay } = await import('@/lib/worship/codec')
  const on = async (f: () => unknown) => {
    globals(storage)
    vi.setSystemTime(Date.now() + 5000)
    await f()
    await engine._idle()
  }
  return {
    storage, engine, dhikr: useDhikr,
    log: () => w.useWorship.getState(),
    excused: () => w.useExcused.getState(),
    adhkar: w.trackAdhkar,
    val: (d: string, f: string) => decodeDay(d, w.useWorship.getState().days[d] ?? '')[f]?.v,
    owed: () => owed(w.useWorship.getState()),
    on,
    signIn: () => on(() => engine.start(USER)),
    sync: () => on(() => engine.sync('test')),
  }
}
const remote = (k: string) => repo.dump().get(USER.id)?.stores[k]?.data as any
const D = '2026-03-01'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
  vi.setSystemTime(new Date('2026-03-01T10:00:00Z'))
  repo = memoryRepo()
  puts = []
  offline = false
  oldServer = false
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('worship sync', () => {
  it('a tracker nobody has used uploads nothing and has the hash of an empty object', async () => {
    const a = await device()
    await a.signIn()
    expect(Object.keys(puts[0].stores)).not.toContain('noor-worship')
    expect(Object.keys(puts[0].stores)).not.toContain('noor-worship-private')
    const n = puts.length
    await a.sync()
    expect(puts.length).toBe(n)
    const { hashData } = await import('@/lib/sync/merge')
    const meta = JSON.parse(a.storage.getItem('nq-sync-meta')!)
    expect(meta.stores['noor-worship']).toMatchObject({ hash: hashData({}), updatedAt: null })
  })

  it('two devices marking the same day offline keep every mark, and make-ups on both add up', async () => {
    const a = await device()
    const b = await device()
    await a.on(() => {
      a.log().markPrayer(D, 'fajr', 'o')
      a.log().setQada({ f: 50 })
    })
    await a.signIn()
    await b.signIn()
    expect(b.val(D, 'f')).toBe('o')

    await a.on(() => {
      a.log().markPrayer(D, 'dhuhr', 'j')
      a.log().countQada('f', 2)
    })
    await b.on(() => {
      b.log().markPrayer(D, 'asr', 'l')
      b.log().countQada('f', 3)
    })
    await a.sync()
    await b.sync()
    await a.sync()
    for (const d of [a, b]) {
      expect([d.val(D, 'f'), d.val(D, 'd'), d.val(D, 'a')]).toEqual(['o', 'j', 'l'])
      expect(d.owed().f).toBe(45)
    }
    // settled: nobody keeps pushing
    const n = puts.length
    await b.sync()
    await a.sync()
    expect(puts.length).toBe(n)
  })

  it('clearing everything on one device is not undone by the other', async () => {
    const a = await device()
    const b = await device()
    await a.on(() => a.log().markPrayer(D, 'fajr', 'o'))
    await a.signIn()
    await b.signIn()
    await b.on(() => b.log().markPrayer(D, 'dhuhr', 'o')) // not synced yet
    await a.on(() => a.log().reset())
    await a.sync()
    await b.sync()
    await a.sync()
    expect(a.log().days).toEqual({})
    expect(b.log().days).toEqual({})
    await b.on(() => b.log().markPrayer(D, 'asr', 'o'))
    await b.sync()
    await a.sync()
    expect(a.val(D, 'a')).toBe('o')
  })

  it('excused days stay on the device; sharing sends them; turning it off removes them from the cloud and stops the other device', async () => {
    const a = await device()
    const b = await device()
    await a.on(() => {
      a.log().markPrayer(D, 'fajr', 'o')
      a.excused().setDay(D, true)
    })
    await a.signIn()
    await b.signIn()
    expect(remote('noor-worship-private')).toBeUndefined()
    expect(JSON.stringify(puts)).not.toContain('noor-worship-private')

    await a.on(() => a.excused().setShare(true))
    await a.sync()
    expect(Object.keys(remote('noor-worship-private').days)).toEqual([D])
    // the other device has not been asked, so it neither shows nor touches them
    await b.on(() => b.log().markPrayer(D, 'dhuhr', 'o'))
    await b.sync()
    expect(b.excused().days).toEqual({})
    expect(Object.keys(remote('noor-worship-private').days)).toEqual([D])
    await b.on(() => b.excused().setShare(true))
    await b.sync()
    expect(Object.keys(b.excused().days)).toEqual([D])

    await a.on(() => a.excused().setShare(false))
    await a.sync()
    expect(remote('noor-worship-private').days).toBeUndefined()
    await b.on(() => b.excused().setDay('2026-03-02', true))
    await b.sync()
    await a.sync()
    expect(remote('noor-worship-private').days).toBeUndefined()
    expect(Object.keys(b.excused().days)).toHaveLength(2)
    expect(Object.keys(a.excused().days)).toHaveLength(1)
    const n = puts.length
    await b.sync()
    await a.sync()
    expect(puts.length).toBe(n)
  })

  it('an older server that does not know the store still takes everything else', async () => {
    oldServer = true
    const a = await device()
    await a.on(() => a.log().markPrayer(D, 'fajr', 'o'))
    await a.signIn()
    expect(remote('noor-dhikr')).toBeDefined()
    expect(remote('noor-worship')).toBeUndefined()
    expect(a.val(D, 'f')).toBe('o')
  })
})

describe('worship store', () => {
  it('counting down never goes below zero, and a corrected day leaves no hidden credit', async () => {
    const a = await device()
    await a.on(() => {
      a.log().markPrayer(D, 'asr', 'q')
      a.log().countQada('a', 1)
      a.log().countQada('a', 1)
    })
    expect(a.owed().a).toBe(0)
    await a.on(() => a.log().markPrayer(D, 'asr', 'l')) // it had been prayed after all
    await a.on(() => a.log().markPrayer('2026-02-28', 'asr', 'q'))
    expect(a.owed().a).toBe(1)
  })
  it('witr follows a missed Isha into the count and back out, but never over a witr that was prayed', async () => {
    const a = await device()
    await a.on(() => a.log().markPrayer(D, 'isha', 'q', true))
    expect(a.owed()).toMatchObject({ i: 1, w: 1 })
    await a.on(() => a.log().markPrayer(D, 'isha', 'l', true))
    expect(a.owed()).toMatchObject({ i: 0, w: 0 })
    await a.on(() => {
      a.log().mark(D, 'w', 'y')
      a.log().markPrayer(D, 'isha', 'q', true)
    })
    expect(a.owed()).toMatchObject({ i: 1, w: 0 })
  })
  it('remembers finished adhkar only for someone who uses the tracker, and never overrides a removed tick', async () => {
    const a = await device()
    let f = { day: D, morning: true, evening: false }
    const subs = new Set<() => void>()
    const stop = a.adhkar({ finished: () => f, subscribe: (s) => (subs.add(s), () => void subs.delete(s)) })
    subs.forEach((s) => s())
    expect(a.log().days).toEqual({})
    await a.on(() => a.log().markPrayer(D, 'fajr', 'o'))
    expect(a.val(D, 'b')).toBe('y')
    await a.on(() => a.log().mark(D, 'b', 'n'))
    f = { ...f, evening: true }
    subs.forEach((s) => s())
    expect([a.val(D, 'b'), a.val(D, 'e')]).toEqual(['n', 'y'])
    stop()
    expect(subs.size).toBe(0)
  })
  it('survives a reload and a damaged copy in storage', async () => {
    const storage = new MemStorage()
    const a = await device(storage)
    await a.on(() => a.log().markPrayer(D, 'fajr', 'j'))
    expect((await device(storage)).val(D, 'f')).toBe('j')
    storage.setItem('noor-worship', JSON.stringify({ state: { days: 5, prefs: [], base: null, resetAt: {} }, version: 1 }))
    expect((await device(storage)).log().days).toEqual({})
  })
})
