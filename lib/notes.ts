/**
 * Private ayah notes / reflections. Pure helpers — no I/O, no clocks (timestamps are passed in), no zustand.
 *
 * Storage: `ayahNotes` in the quran-store, a map keyed by "surah:ayah". A note exists independently of a bookmark.
 * Deleting never removes the key; it writes a tombstone `{ text: '', deleted: true, updatedAt }`, so the delete
 * syncs and cannot be undone by another device's older copy. Conflict rule is last-write-wins per note (`updatedAt`).
 * Notes stored on bookmarks by older versions (`importantAyahs[].note`) are still read as notes (see `withLegacyNotes`).
 */

export const MAX_NOTE_LENGTH = 2000
/** Tombstones older than this are dropped when a note is written (matches the sync tombstone TTL). */
export const NOTE_TOMBSTONE_TTL_MS = 90 * 86_400_000

export interface AyahNote {
  text: string
  updatedAt: string
  deleted?: true
}
export type AyahNotes = Record<string, AyahNote>

export interface NoteEntry {
  key: string
  surah: number
  ayah: number
  text: string
  updatedAt: string
}

const ts = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Date.parse(String(v ?? ''))
  return Number.isFinite(n) ? n : 0
}
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const KEY_RE = /^\d{1,3}:\d{1,3}$/

export const noteKey = (surah: number, ayah: number) => `${surah}:${ayah}`

/** Trim and cap to MAX_NOTE_LENGTH characters (code points, so emoji / surrogate pairs are never split). */
export function normalizeNoteText(text: unknown): string {
  const s = typeof text === 'string' ? text.trim() : ''
  const cps = Array.from(s)
  return cps.length > MAX_NOTE_LENGTH ? cps.slice(0, MAX_NOTE_LENGTH).join('').trimEnd() : s
}
export const noteLength = (text: string) => Array.from(text).length
/**
 * Cap a draft while typing to MAX_NOTE_LENGTH code points (no trimming). Inputs use this instead of a native
 * `maxLength`, which counts UTF-16 units and would disagree with the counter (`noteLength`) for emoji etc.
 */
export function clampNoteDraft(text: string): string {
  if (text.length <= MAX_NOTE_LENGTH) return text // UTF-16 length is an upper bound of the code-point count
  const cps = Array.from(text)
  return cps.length > MAX_NOTE_LENGTH ? cps.slice(0, MAX_NOTE_LENGTH).join('') : text
}

/** Validate one wire entry; returns null when it is unusable. */
function cleanEntry(v: unknown): AyahNote | null {
  if (!isObj(v) || !ts(v.updatedAt)) return null
  const updatedAt = String(v.updatedAt)
  if (v.deleted === true) return { text: '', updatedAt, deleted: true }
  const text = normalizeNoteText(v.text)
  return text ? { text, updatedAt } : null
}

function cleanRaw(v: unknown): AyahNotes {
  const out: AyahNotes = {}
  if (!isObj(v)) return out
  for (const [k, e] of Object.entries(v)) {
    if (!KEY_RE.test(k)) continue
    const c = cleanEntry(e)
    if (c) out[k] = c
  }
  return out
}

/**
 * Drop tombstones more than NOTE_TOMBSTONE_TTL_MS older than the newest entry of the map. The reference is taken from
 * the data, not a clock, so two devices pruning the same (merged) map always get the same result, and the newest
 * entry is never dropped, so a non-empty map never prunes down to empty. `nowMs` (tests) moves the reference later.
 */
export function pruneNotes(notes: AyahNotes, nowMs?: number): AyahNotes {
  let ref = nowMs ?? 0
  for (const e of Object.values(notes)) ref = Math.max(ref, ts(e.updatedAt))
  const out: AyahNotes = {}
  for (const [k, e] of Object.entries(notes)) if (!(e.deleted && ref - ts(e.updatedAt) > NOTE_TOMBSTONE_TTL_MS)) out[k] = e
  return out
}

/** Sanitise a whole map from the network / disk. Garbage keys and entries are dropped, stale tombstones pruned. */
export function cleanNotes(v: unknown, nowMs?: number): AyahNotes {
  return pruneNotes(cleanRaw(v), nowMs)
}

/** Notes found on bookmarks (older versions) that have no entry in the map. */
function legacyOnly(state: { importantAyahs?: unknown }, map: AyahNotes): AyahNotes {
  const out: AyahNotes = {}
  if (!Array.isArray(state.importantAyahs)) return out
  for (const b of state.importantAyahs) {
    if (!isObj(b) || typeof b.note !== 'string' || b.surahNumber == null || b.ayahNumber == null) continue
    const k = noteKey(Number(b.surahNumber), Number(b.ayahNumber))
    if (k in map || k in out || !KEY_RE.test(k)) continue
    const text = normalizeNoteText(b.note)
    if (text) out[k] = { text, updatedAt: new Date(ts(b.createdAt)).toISOString() }
  }
  return out
}

/** Notes map plus notes found on bookmarks (older versions); a map entry (even a tombstone) always wins over legacy. */
export function withLegacyNotes(state: { ayahNotes?: unknown; importantAyahs?: unknown }): AyahNotes {
  const map = cleanRaw(state.ayahNotes)
  return { ...map, ...legacyOnly(state, map) }
}

/**
 * Last-write-wins between two candidates for one key. On an exact tie a real map entry beats a legacy bookmark note,
 * then a delete wins, then the lexicographically larger text (deterministic).
 */
function pick(x: AyahNote, y: AyahNote, xLegacy = false, yLegacy = false): AyahNote {
  const dx = ts(x.updatedAt)
  const dy = ts(y.updatedAt)
  if (dx !== dy) return dy > dx ? y : x
  if (xLegacy !== yLegacy) return xLegacy ? y : x
  if (!!x.deleted !== !!y.deleted) return x.deleted ? x : y
  return y.text > x.text ? y : x
}

/** Last-write-wins per key (ties: see `pick`); the result is pruned like `cleanNotes`. */
export function mergeNotes(a: unknown, b: unknown): AyahNotes {
  const out = cleanRaw(a)
  for (const [k, y] of Object.entries(cleanRaw(b))) out[k] = out[k] ? pick(out[k], y) : y
  return pruneNotes(out)
}

/**
 * Merge the notes of two whole quran-store states: their maps plus the notes older clients keep on bookmarks. Within
 * one state its map entry wins over its own bookmark note; across states it is last-write-wins, and on a timestamp tie
 * a map entry beats the other side's legacy note.
 */
export function mergeNoteStates(a: { ayahNotes?: unknown; importantAyahs?: unknown }, b: { ayahNotes?: unknown; importantAyahs?: unknown }): AyahNotes {
  const ma = cleanRaw(a.ayahNotes)
  const mb = cleanRaw(b.ayahNotes)
  const la = legacyOnly(a, ma)
  const lb = legacyOnly(b, mb)
  const out: AyahNotes = {}
  for (const k of new Set([...Object.keys(ma), ...Object.keys(la), ...Object.keys(mb), ...Object.keys(lb)])) {
    const x = ma[k] ?? la[k]
    const y = mb[k] ?? lb[k]
    out[k] = !x ? y : !y ? x : pick(x, y, !ma[k], !mb[k])
  }
  return pruneNotes(out)
}

/** Set (or, with empty text, delete) a note. Returns a new map; prunes stale tombstones. */
export function writeNote(notes: AyahNotes | undefined, key: string, text: string, nowIso: string): AyahNotes {
  const next: AyahNotes = {}
  const now = ts(nowIso)
  for (const [k, e] of Object.entries(notes ?? {})) if (!(e.deleted && now - ts(e.updatedAt) > NOTE_TOMBSTONE_TTL_MS)) next[k] = e
  const clean = normalizeNoteText(text)
  next[key] = clean ? { text: clean, updatedAt: nowIso } : { text: '', updatedAt: nowIso, deleted: true }
  return next
}

/** Live notes, newest first. `legacy` = also read notes still sitting on bookmarks. */
export function listNotes(state: { ayahNotes?: unknown; importantAyahs?: unknown }): NoteEntry[] {
  const out: NoteEntry[] = []
  for (const [key, e] of Object.entries(withLegacyNotes(state))) {
    if (e.deleted) continue
    const [surah, ayah] = key.split(':').map(Number)
    out.push({ key, surah, ayah, text: e.text, updatedAt: e.updatedAt })
  }
  return out.sort((x, y) => ts(y.updatedAt) - ts(x.updatedAt) || x.surah - y.surah || x.ayah - y.ayah)
}

/** Cheap per-row check (no full map clean): the note entry decides; legacy bookmark notes only count when there is none. */
export function hasNote(state: { ayahNotes?: unknown; importantAyahs?: unknown }, surah: number, ayah: number): boolean {
  const map = state.ayahNotes
  const e = isObj(map) ? map[noteKey(surah, ayah)] : undefined
  if (isObj(e)) return e.deleted !== true && typeof e.text === 'string' && e.text.trim() !== ''
  if (!Array.isArray(state.importantAyahs)) return false
  return state.importantAyahs.some((b) => isObj(b) && b.surahNumber === surah && b.ayahNumber === ayah && typeof b.note === 'string' && b.note.trim() !== '')
}

export function getNoteText(state: { ayahNotes?: unknown; importantAyahs?: unknown }, surah: number, ayah: number): string {
  const e = withLegacyNotes(state)[noteKey(surah, ayah)]
  return e && !e.deleted ? e.text : ''
}

/** Case-insensitive match on note text or the "s:a" reference. */
export function filterNotes(notes: NoteEntry[], query: string): NoteEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) return notes
  return notes.filter((n) => n.text.toLowerCase().includes(q) || n.key.includes(q))
}

/**
 * Fold bookmark notes into a notes map. NOT used as a persist migration (that would change an upgraded device's
 * synced hash and let it win LWW, see lib/store.ts); kept for import / tests. Readers use `withLegacyNotes` instead.
 */
export function migrateNotesState<T extends Record<string, unknown>>(state: T): T & { ayahNotes: AyahNotes } {
  return { ...state, ayahNotes: withLegacyNotes(state) }
}

// ---------- export ----------
export interface ExportOptions {
  /** display name of a surah, e.g. "Al-Baqarah" */
  surahName?: (surah: number) => string
  title?: string
  /** e.g. an ISO date shown under the title */
  date?: string
}
const label = (n: NoteEntry, o: ExportOptions) => `${o.surahName?.(n.surah) ?? `Surah ${n.surah}`} ${n.key}`
const byQuranOrder = (a: NoteEntry, b: NoteEntry) => a.surah - b.surah || a.ayah - b.ayah

export function notesToMarkdown(notes: NoteEntry[], o: ExportOptions = {}): string {
  const lines = [`# ${o.title ?? 'My Quran notes'}`, '']
  if (o.date) lines.push(`_${o.date}_`, '')
  for (const n of [...notes].sort(byQuranOrder)) {
    lines.push(`## ${label(n, o)}`, '', ...n.text.split('\n').map((l) => `> ${l}`), '', `_${n.updatedAt.slice(0, 10)}_`, '')
  }
  return lines.join('\n').trimEnd() + '\n'
}

export function notesToText(notes: NoteEntry[], o: ExportOptions = {}): string {
  const parts = [o.title ?? 'My Quran notes']
  if (o.date) parts.push(o.date)
  const head = parts.join('\n')
  const body = [...notes].sort(byQuranOrder).map((n) => `${label(n, o)}\n${n.text}`)
  return [head, ...body].join('\n\n') + '\n'
}
