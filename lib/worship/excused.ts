/**
 * Excused days (menstruation, postnatal bleeding). Kept in their own store because they are private: by default they
 * never leave the device, and not even an empty record of them is sent.
 *
 * Sharing is opted into per device. Opting out anywhere is for the whole account: `off` records when, the cloud copy is
 * replaced by that marker alone, and every other device that sees it stops sharing too (each keeps its own days). So
 * sharing can only be turned on by the person holding a device, but turning it off once is enough.
 */
import { isDateKey } from './codec'

export interface ExcusedData {
  /** date → `1` (excused) or `0` (removed) followed by when, base 36 epoch seconds */
  days: Record<string, string>
  /** this device's switch; never synced itself */
  share: boolean
  shareAt: number
  /** latest opt-out on any device, epoch seconds */
  off: number
  resetAt: number
}
export interface ExcusedWire {
  days?: Record<string, string>
  off?: number
  resetAt?: number
}

export const emptyExcused = (): ExcusedData => ({ days: {}, share: false, shareAt: 0, off: 0, resetAt: 0 })

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const sec = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)
const atOf = (s: string) => parseInt(s.slice(1), 36)

function normalizeDays(raw: unknown, resetAt: number): Record<string, string> {
  const out: Record<string, string> = {}
  if (isObj(raw)) for (const d of Object.keys(raw).sort()) if (isDateKey(d) && typeof raw[d] === 'string' && /^[01][0-9a-z]{1,8}$/.test(raw[d] as string) && atOf(raw[d] as string) > resetAt) out[d] = raw[d] as string
  return out
}

export function normalizeExcused(raw: unknown): ExcusedData {
  const r = isObj(raw) ? raw : {}
  const resetAt = sec(r.resetAt)
  return { days: normalizeDays(r.days, resetAt), share: r.share === true, shareAt: sec(r.shareAt), off: sec(r.off), resetAt }
}

export const isSharing = (s: ExcusedData) => s.share && s.shareAt > s.off
export const isExcused = (s: Pick<ExcusedData, 'days'>, date: string) => s.days[date]?.[0] === '1'
export const excusedDates = (s: Pick<ExcusedData, 'days'>): Set<string> => new Set(Object.keys(s.days).filter((d) => s.days[d][0] === '1'))

/** What may leave the device: everything while sharing, only the opt-out marker after sharing was turned off, else nothing. */
export function excusedWire(s: ExcusedData): ExcusedWire {
  const out: ExcusedWire = {}
  if (s.off) out.off = s.off
  if (!isSharing(s)) return out
  if (Object.keys(s.days).length) out.days = s.days
  if (s.resetAt) out.resetAt = s.resetAt
  return out
}

function wire(raw: unknown): Required<ExcusedWire> {
  const n = normalizeExcused(raw)
  return { days: n.days, off: n.off, resetAt: n.resetAt }
}
function mergeDays(a: Record<string, string>, b: Record<string, string>) {
  const out = { ...a }
  for (const [d, y] of Object.entries(b)) {
    const x = out[d]
    out[d] = x === undefined || atOf(y) > atOf(x) || (atOf(y) === atOf(x) && y > x) ? y : x
  }
  return out
}

/** Merge of two cloud payloads: a later opt-out removes everything shared before it. */
export function mergeExcusedWire(rawA: unknown, rawB: unknown): ExcusedWire {
  const a = wire(rawA)
  const b = wire(rawB)
  const lead = a.off === b.off ? null : a.off > b.off ? a : b
  const resetAt = lead ? lead.resetAt : Math.max(a.resetAt, b.resetAt)
  const days = lead ? lead.days : normalizeDays(mergeDays(a.days, b.days), resetAt)
  return { ...(Object.keys(days).length ? { days } : {}), ...(lead || a.off ? { off: lead ? lead.off : a.off } : {}), ...(resetAt ? { resetAt } : {}) }
}

/** Take in a cloud payload. Days on this device are never dropped because someone opted out elsewhere. */
export function applyExcusedWire(s: ExcusedData, raw: unknown): ExcusedData {
  const w = wire(raw)
  const next = { ...s, off: Math.max(s.off, w.off) }
  if (!isSharing(next)) return next
  const resetAt = Math.max(s.resetAt, w.resetAt)
  return { ...next, resetAt, days: normalizeDays(mergeDays(s.days, w.days), resetAt) }
}

/** Should this device's copy take part in a sync at all? (`remote` = the cloud copy, if there is one) */
export function excusedTakesPart(s: ExcusedData, remote: unknown): boolean {
  if (isSharing(s)) return remote !== undefined || Object.keys(excusedWire(s)).length > 0
  // private: only to take an earlier shared copy down
  return s.off > 0 && remote !== undefined && wire(remote).off < s.off
}

export function setExcusedDay(s: ExcusedData, date: string, on: boolean, now: number): ExcusedData {
  if (!isDateKey(date) || isExcused(s, date) === on) return s
  const at = Math.max(Math.floor(now), s.resetAt + 1, s.days[date] ? atOf(s.days[date]) + 1 : 0)
  const days = { ...s.days, [date]: `${on ? 1 : 0}${at.toString(36)}` }
  return { ...s, days: normalizeDays(days, s.resetAt) }
}
export function setSharing(s: ExcusedData, on: boolean, now: number): ExcusedData {
  if (on === isSharing(s)) return s
  const t = Math.floor(now)
  return on ? { ...s, share: true, shareAt: Math.max(t, s.off + 1) } : { ...s, share: false, off: Math.max(t, s.shareAt, s.off + 1) }
}
export function resetExcused(s: ExcusedData, now: number): ExcusedData {
  const last = Math.max(s.resetAt, ...Object.values(s.days).map(atOf))
  return { ...s, days: {}, resetAt: Object.keys(s.days).length || s.resetAt ? Math.max(Math.floor(now), last) : 0 }
}
