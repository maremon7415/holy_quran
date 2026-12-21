/**
 * The worship log as data: normalising, merging, changing. Pure: every function takes the time (epoch seconds) it needs.
 *
 * Merge rules (two devices that both changed while apart):
 *  - days     : per day and per field, the later mark wins; a cleared mark is a mark, so clearing also wins
 *  - prefs    : each setting is its own last-write-wins register
 *  - qada     : `base` is the number the user set (last write wins, per prayer). What was prayed since is counted per
 *               device in `done`, each device writing only its own counter, so two devices that both count down add up.
 *               A counter belongs to the base it was started under: setting a new number (or a reset, which is a base
 *               of zero for everything) starts the count again.
 *  - resetAt  : anything stamped at or before the latest reset is dropped, so an old copy cannot bring it back
 * All of it is commutative, associative and idempotent (property-tested), so devices settle on the same data.
 */
import { decodeDay, encodeDay, isDateKey, isField, mergeDayMarks, type DayMarks } from './codec'

/** what a make-up count can be about: the field letters of the prayers, witr and fasts */
export const QADA_KINDS = ['f', 'd', 'a', 'm', 'i', 'w', 'z'] as const
export type QadaKind = (typeof QADA_KINDS)[number]
export const QADA_MAX = 99_999

export type PrefValue = string | number | boolean
/** [value, set at] */
export type Register = [PrefValue, number]
/** [count the user set, set at] */
export type QadaBase = [number, number]
/** [made up since, the base's time it counts from, written at] */
export type QadaDone = [number, number, number]

export interface WorshipData {
  days: Record<string, string>
  prefs: Record<string, Register>
  base: Partial<Record<QadaKind, QadaBase>>
  done: Record<string, Partial<Record<QadaKind, QadaDone>>>
  /** epoch seconds of the last "clear everything" (0 = never) */
  resetAt: number
}

export const emptyWorship = (): WorshipData => ({ days: {}, prefs: {}, base: {}, done: {}, resetAt: 0 })

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
/** When the running count of a kind began: the number the user last set, or a later reset (which sets it to zero). */
export const countingSince = (s: Pick<WorshipData, 'base' | 'resetAt'>, k: QadaKind) => Math.max(s.base[k]?.[1] ?? 0, s.resetAt)
const isKind = (k: string): k is QadaKind => (QADA_KINDS as readonly string[]).includes(k)
const sec = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null)
const clampCount = (n: number) => Math.min(QADA_MAX, Math.max(0, Math.round(n)))
const sorted = <T>(o: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))

function pruneDay(marks: DayMarks, resetAt: number): DayMarks {
  if (!resetAt) return marks
  return Object.fromEntries(Object.entries(marks).filter(([, m]) => m.at > resetAt))
}

/** Repairs or drops anything malformed (an old build, a restored backup, a remote copy) and puts it in canonical form. */
export function normalizeWorship(raw: unknown): WorshipData {
  const r = isObj(raw) ? raw : {}
  const resetAt = sec(r.resetAt) ?? 0
  const days: Record<string, string> = {}
  if (isObj(r.days))
    for (const [d, s] of Object.entries(r.days)) {
      if (!isDateKey(d) || typeof s !== 'string') continue
      const enc = encodeDay(d, pruneDay(decodeDay(d, s), resetAt))
      if (enc) days[d] = enc
    }
  const prefs: Record<string, Register> = {}
  if (isObj(r.prefs))
    for (const [k, v] of Object.entries(r.prefs)) {
      if (!/^[a-z][\w:~-]{0,31}$/i.test(k) || !Array.isArray(v)) continue
      const at = sec(v[1])
      const val = v[0]
      if (at === null || at <= resetAt || !(typeof val === 'boolean' || (typeof val === 'number' && Number.isFinite(val)) || typeof val === 'string')) continue
      prefs[k] = [typeof val === 'string' ? val.slice(0, 80) : val, at]
    }
  const base: WorshipData['base'] = {}
  if (isObj(r.base))
    for (const [k, v] of Object.entries(r.base)) {
      if (!isKind(k) || !Array.isArray(v)) continue
      const at = sec(v[1])
      if (typeof v[0] !== 'number' || !Number.isFinite(v[0]) || at === null || at <= resetAt) continue
      base[k] = [clampCount(v[0]), at]
    }
  const done: WorshipData['done'] = {}
  if (isObj(r.done))
    for (const [dev, kinds] of Object.entries(r.done)) {
      if (!/^[a-z0-9]{1,16}$/i.test(dev) || !isObj(kinds)) continue
      const row: Partial<Record<QadaKind, QadaDone>> = {}
      for (const [k, v] of Object.entries(kinds)) {
        if (!isKind(k) || !Array.isArray(v)) continue
        const from = sec(v[1])
        const at = sec(v[2])
        if (typeof v[0] !== 'number' || !Number.isFinite(v[0]) || from === null || at === null || at <= resetAt) continue
        // counted under a number that has since been replaced or cleared
        if (from !== Math.max(base[k]?.[1] ?? 0, resetAt)) continue
        row[k] = [Math.round(v[0]), from, at]
      }
      if (Object.keys(row).length) done[dev] = sorted(row)
    }
  return { days: sorted(days), prefs: sorted(prefs), base: sorted(base), done: sorted(done), resetAt }
}

export const isUntouched = (s: WorshipData) => !s.resetAt && !Object.keys(s.days).length && !Object.keys(s.prefs).length && !Object.keys(s.base).length && !Object.keys(s.done).length

/** Whether anyone has used the tracker itself. The Hijri-date setting lives here too, but choosing it is not tracking. */
export const usesTracker = (s: WorshipData) => !isUntouched({ ...s, prefs: Object.fromEntries(Object.entries(s.prefs).filter(([k]) => k !== 'moon')) })

/** What goes over the wire: empty parts are left out, so a tracker nobody has used is `{}`. */
export function toWire(s: WorshipData): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const k of ['days', 'prefs', 'base', 'done'] as const) if (Object.keys(s[k]).length) out[k] = s[k]
  if (s.resetAt) out.resetAt = s.resetAt
  return out
}

const cmp = (a: unknown, b: unknown) => (JSON.stringify(a) >= JSON.stringify(b) ? 1 : -1)
function mergeMap<T>(a: Record<string, T>, b: Record<string, T>, at: (x: T) => number[]): Record<string, T> {
  const out: Record<string, T> = { ...a }
  for (const [k, y] of Object.entries(b)) {
    const x = out[k]
    if (x === undefined) {
      out[k] = y
      continue
    }
    const tx = at(x)
    const ty = at(y)
    const i = tx.findIndex((v, n) => v !== ty[n])
    out[k] = i < 0 ? (cmp(x, y) > 0 ? x : y) : tx[i] > ty[i] ? x : y
  }
  return out
}

export function mergeWorship(rawA: unknown, rawB: unknown): WorshipData {
  const a = normalizeWorship(rawA)
  const b = normalizeWorship(rawB)
  const days: Record<string, string> = { ...a.days }
  for (const [d, s] of Object.entries(b.days)) {
    const x = days[d]
    if (x === undefined) days[d] = s
    else if (x !== s) days[d] = encodeDay(d, mergeDayMarks(decodeDay(d, x), decodeDay(d, s)))
  }
  const done: WorshipData['done'] = { ...a.done }
  for (const [dev, row] of Object.entries(b.done)) done[dev] = mergeMap(done[dev] ?? {}, row, (v) => [(v as QadaDone)[1], (v as QadaDone)[2]]) as Partial<Record<QadaKind, QadaDone>>
  // the final pass drops what the newer reset or the newer base makes obsolete
  return normalizeWorship({
    days,
    prefs: mergeMap(a.prefs, b.prefs, (v) => [v[1]]),
    base: mergeMap(a.base as Record<string, QadaBase>, b.base as Record<string, QadaBase>, (v) => [v[1]]),
    done,
    resetAt: Math.max(a.resetAt, b.resetAt),
  })
}

/* ───────── changes ───────── */

/** a time that is later than everything it must replace, even when a device clock runs behind */
const after = (now: number, ...prev: (number | undefined)[]) => Math.max(Math.floor(now), ...prev.map((p) => (p === undefined ? 0 : p + 1)))

/** Set fields of one day; value null clears. Unchanged values keep their time (no needless sync). */
export function setMarks(s: WorshipData, date: string, set: Record<string, string | null>, now: number): WorshipData {
  if (!isDateKey(date)) return s
  const marks = { ...decodeDay(date, s.days[date] ?? '') }
  let changed = false
  for (const [f, v] of Object.entries(set)) {
    if (!isField(f)) continue
    const cur = marks[f]
    if ((cur?.v ?? null) === v || (v === null && (!cur || cur.v === '-'))) continue
    marks[f] = { v: v ?? '-', at: after(now, cur?.at, s.resetAt || undefined, s.base[f as QadaKind]?.[1]) }
    changed = true
  }
  return changed ? { ...s, days: sorted({ ...s.days, [date]: encodeDay(date, marks) }) } : s
}

export function setPref(s: WorshipData, key: string, value: PrefValue, now: number): WorshipData {
  const cur = s.prefs[key]
  if (cur && cur[0] === value) return s
  return { ...s, prefs: sorted({ ...s.prefs, [key]: [value, after(now, cur?.[1], s.resetAt || undefined)] as Register }) }
}

/** The user states how many are owed; counting starts again from there. */
export function setQadaBase(s: WorshipData, counts: Partial<Record<QadaKind, number>>, now: number): WorshipData {
  const base = { ...s.base }
  for (const [k, n] of Object.entries(counts) as [QadaKind, number][]) {
    if (!isKind(k) || !Number.isFinite(n)) continue
    // later than every mark and count it replaces, so none of them is counted twice
    const marks = Object.entries(s.days).map(([d, v]) => decodeDay(d, v)[k]?.at)
    const counters = Object.values(s.done).map((r) => r[k]?.[2])
    let last = Math.max(s.resetAt, base[k]?.[1] ?? 0)
    for (const t of [...marks, ...counters]) if (t !== undefined && t > last) last = t
    base[k] = [clampCount(n), Math.max(Math.floor(now), last + 1)]
  }
  return normalizeWorship({ ...s, base })
}

/** This device made up `n` of a kind (negative = undo). */
export function countQada(s: WorshipData, device: string, kind: QadaKind, n: number, now: number): WorshipData {
  const from = countingSince(s, kind)
  const cur = s.done[device]?.[kind]
  const value = (cur && cur[1] === from ? cur[0] : 0) + n
  const row = { ...s.done[device], [kind]: [value, from, after(now, cur?.[2], from || undefined)] as QadaDone }
  return { ...s, done: sorted({ ...s.done, [device]: sorted(row) }) }
}

/**
 * The app's Ramadan screen used to keep its own "a day later" switch, off by default. On is a real choice, so it moves
 * here; off cannot be told from never touched, so it is dropped. It carries no time: it gets the earliest one that
 * counts, and a dated choice made on another device still wins. A stored 0 gives way, because the tracker wrote one when
 * the already selected option was tapped, and the alarms the reader set for the later day must not move.
 */
export const adoptRamadanShift = (s: WorshipData): WorshipData => (s.prefs.moon && s.prefs.moon[0] !== 0 ? s : setPref(s, 'moon', 1, 1))

export const resetWorship = (s: WorshipData, now: number): WorshipData => {
  // later than anything on this device, so nothing here survives the merge with an old copy
  let last = s.resetAt
  for (const [d, v] of Object.entries(s.days)) for (const m of Object.values(decodeDay(d, v))) last = Math.max(last, m.at)
  for (const [, at] of [...Object.values(s.prefs), ...Object.values(s.base)] as [unknown, number][]) last = Math.max(last, at)
  for (const r of Object.values(s.done)) for (const v of Object.values(r)) last = Math.max(last, v![2])
  return { ...emptyWorship(), resetAt: Math.max(Math.floor(now), last) }
}
