/**
 * Reading-comfort model shared by web and mobile: line spacing, "Large text / easy-read" mode and
 * font-size stepping. Pure functions only (no React, no DOM) so both platforms and the tests use one source.
 *
 * Persisted fields (`lineSpacing`, `easyRead` in lib/stores/reader.ts) are optional on disk: anything missing,
 * malformed or out of range falls back to the defaults below.
 */

export const LINE_SPACING_MIN = 0.9
export const LINE_SPACING_MAX = 1.6
export const LINE_SPACING_STEP = 0.1
export const LINE_SPACING_DEFAULT = 1

export const ARABIC_SIZE_MIN = 22
export const ARABIC_SIZE_MAX = 56
export const TRANS_SIZE_MIN = 13
export const TRANS_SIZE_MAX = 26

/** Easy-read: bigger translation, a little bigger Arabic, more air between lines. */
export const EASY_TRANS_SCALE = 1.25
export const EASY_ARABIC_SCALE = 1.1
export const EASY_EXTRA_SPACING = 0.2
export const EASY_TRANS_CAP = 34
export const EASY_ARABIC_CAP = 64
export const LINE_SPACING_EASY_CAP = 1.8

const round1 = (n: number) => Math.round(n * 10) / 10

/** Snap + clamp a line-spacing multiplier; anything that is not a finite number becomes the default. */
export function clampLineSpacing(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return LINE_SPACING_DEFAULT
  return round1(Math.min(LINE_SPACING_MAX, Math.max(LINE_SPACING_MIN, v)))
}

export interface ComfortInput {
  arabicSize: number
  transSize: number
  lineSpacing?: number
  easyRead?: boolean
}

export interface Comfort {
  arabicSize: number
  transSize: number
  /** multiplier applied to every line-height (Arabic and translations) */
  lineScale: number
}

/** The sizes and spacing actually rendered once easy-read is taken into account. */
export function effectiveComfort(p: ComfortInput): Comfort {
  const spacing = clampLineSpacing(p.lineSpacing)
  if (!p.easyRead) return { arabicSize: p.arabicSize, transSize: p.transSize, lineScale: spacing }
  return {
    arabicSize: Math.min(EASY_ARABIC_CAP, Math.round(p.arabicSize * EASY_ARABIC_SCALE)),
    transSize: Math.min(EASY_TRANS_CAP, Math.round(p.transSize * EASY_TRANS_SCALE)),
    lineScale: Math.min(LINE_SPACING_EASY_CAP, round1(spacing + EASY_EXTRA_SPACING)),
  }
}

/** Snap a (continuous, e.g. pinch-driven) font size to whole-pixel steps inside [min, max]. */
export function snapFontSize(v: number, min: number, max: number, step = 1): number {
  if (!Number.isFinite(v)) return min
  const snapped = Math.round(v / step) * step
  return Math.min(max, Math.max(min, snapped))
}

/**
 * Persist `migrate` for the `noor-reader` store (v1 -> v2): repairs bad comfort values without adding
 * missing ones. Unknown fields are left untouched so sync from newer clients keeps working.
 */
export function migrateReaderState(persisted: unknown): Record<string, unknown> {
  const s = persisted && typeof persisted === 'object' ? { ...(persisted as Record<string, unknown>) } : {}
  // only repair values that exist: adding defaults would change the synced hash (see lib/stores/reader.ts)
  if (s.lineSpacing !== undefined) s.lineSpacing = clampLineSpacing(s.lineSpacing)
  if (s.easyRead !== undefined) s.easyRead = s.easyRead === true
  return s
}
