/**
 * Arabic / Bangla / Latin normalisation used for search. Pure; client, server and mobile safe.
 *
 * Arabic (loose, the default): harakat, tanween, shadda, sukun, dagger alef, quranic marks and
 * tatweel are dropped; every alef form (إأآٱ) becomes ا, ى/ی become ي, ة becomes ه, ؤ becomes و,
 * ئ becomes ي (a bare hamza ء is kept: dropping it would change every existing index). "Exact" mode only drops marks and tatweel, so the
 * letter variants stay distinct.
 */

const CTRL = /[\u0000-\u001F\u007F]/
const AR_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u200C-\u200F\u2066-\u2069]/
const AR_PUNCT = /[\u060C\u061B\u061F\u066A-\u066D\u06D4.,!?:;"'()[\]{}«»\-–—_/\\*+=<>|~^`@#$%&]/
const AR_LOOSE: Record<string, string> = {
  'إ': 'ا', 'أ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ٲ': 'ا', 'ٳ': 'ا',
  'ى': 'ي', 'ی': 'ي', 'ې': 'ي', 'ۍ': 'ي',
  'ة': 'ه', 'ھ': 'ه', 'ہ': 'ه',
  'ؤ': 'و', 'ئ': 'ي',
  'ک': 'ك', 'ڪ': 'ك',
}

/** Fold one Arabic code unit. '' means "dropped", ' ' a separator. */
export function foldArabicChar(c: string, exact = false): string {
  if (CTRL.test(c)) return ' '
  if (AR_MARKS.test(c)) return ''
  if (AR_PUNCT.test(c)) return ' '
  if (/\s/.test(c)) return ' '
  if (exact) return c
  const m = AR_LOOSE[c]
  return m === undefined ? c : m
}

/** Bangla: long/short vowel spellings are unified, nukta forms decomposed, ZW joiners removed. */
const BN_MAP: Record<string, string> = {
  'ী': 'ি', 'ূ': 'ু', 'ঈ': 'ই', 'ঊ': 'উ',
  '়': '', '\u200c': '', '\u200d': '',
  'ড়': 'ড', 'ঢ়': 'ঢ', 'য়': 'য',
}
/** `joinHyphen`: hyphens vanish (the mobile FTS index folds that way) instead of splitting the word. */
export function foldBanglaChar(c: string, joinHyphen = false): string {
  if (CTRL.test(c)) return ' '
  if (joinHyphen && (c === '-' || c === '\u2010')) return ''
  const m = BN_MAP[c]
  if (m !== undefined) return m
  if (/\s/.test(c) || c === '-' || c === '\u2010') return ' '
  return /[\u0980-\u09FF]/.test(c) ? c : ' '
}

export function foldLatinChar(c: string): string {
  const b = c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  let out = ''
  for (const ch of b) out += /[a-z0-9]/.test(ch) ? ch : ' '
  return out === '' ? '' : out
}

export type SearchScript = 'ar' | 'bn' | 'en'
export const isArabic = (s: string) => /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(s)
export const isBangla = (s: string) => /[\u0980-\u09FF]/.test(s)
export const detectScript = (s: string): SearchScript => (isArabic(s) ? 'ar' : isBangla(s) ? 'bn' : 'en')

/**
 * Fold `text` and keep, for every folded code unit, the index of the source code unit it came from.
 * Whitespace is NOT collapsed here so the map stays one-to-one; use {@link normalizeFor} for plain strings.
 */
export function foldWithMap(text: string, script: SearchScript, exact = false, joinHyphen = false): { folded: string; map: number[] } {
  let folded = ''
  const map: number[] = []
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    const f = script === 'ar' ? foldArabicChar(c, exact) : script === 'bn' ? foldBanglaChar(c, joinHyphen) : foldLatinChar(c)
    for (let k = 0; k < f.length; k++) {
      folded += f[k]
      map.push(i)
    }
  }
  return { folded, map }
}

const collapse = (s: string) => s.replace(/\s+/g, ' ').trim()

export function normalizeArabic(s: string, exact = false) {
  return collapse(foldWithMap(s, 'ar', exact).folded)
}
export function normalizeBangla(s: string) {
  return collapse(foldWithMap(s, 'bn').folded)
}
export const normalizeLatin = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()

export function normalizeFor(s: string, script: SearchScript, exact = false) {
  return script === 'ar' ? normalizeArabic(s, exact) : script === 'bn' ? normalizeBangla(s) : normalizeLatin(s)
}

/** Western digits from Bangla (০-৯), Arabic-Indic (٠-٩) and Persian (۰-۹) numerals. */
export function toAsciiDigits(s: string) {
  return s
    .replace(/[\u09E6-\u09EF]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
}
