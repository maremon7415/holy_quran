/** Query-param validation for GET /api/ayah-card (pure: no server-only imports, unit-tested). */
import { CARD_THEMES, type CardTheme } from './card-themes'

export const CARD_LANGS = ['en', 'bn', 'ar'] as const
export type CardLang = (typeof CARD_LANGS)[number]
export const CARD_THEME_IDS = Object.keys(CARD_THEMES) as CardTheme[]

export interface AyahCardParams { surah: number; ayah: number; lang: CardLang; theme: CardTheme }
export type ParseResult = { ok: true; value: AyahCardParams } | { ok: false; error: string }

const INT = /^\d{1,3}$/

/** surah 1–114, ayah within that surah's verse count, lang ∈ en|bn|ar (default en), theme ∈ card themes (default emerald). */
export function parseAyahCardParams(sp: URLSearchParams, versesCount: (surah: number) => number | undefined): ParseResult {
  const s = sp.get('surah')
  const a = sp.get('ayah')
  if (s == null || !INT.test(s)) return { ok: false, error: 'surah must be an integer from 1 to 114' }
  const surah = Number(s)
  const max = surah >= 1 && surah <= 114 ? versesCount(surah) : undefined
  if (!max) return { ok: false, error: 'surah must be an integer from 1 to 114' }
  if (a == null || !INT.test(a)) return { ok: false, error: `ayah must be an integer from 1 to ${max}` }
  const ayah = Number(a)
  if (ayah < 1 || ayah > max) return { ok: false, error: `ayah must be an integer from 1 to ${max}` }
  const lang = sp.get('lang') ?? 'en'
  if (!(CARD_LANGS as readonly string[]).includes(lang)) return { ok: false, error: `lang must be one of ${CARD_LANGS.join(', ')}` }
  const theme = sp.get('theme') ?? 'emerald'
  if (!(CARD_THEME_IDS as string[]).includes(theme)) return { ok: false, error: `theme must be one of ${CARD_THEME_IDS.join(', ')}` }
  return { ok: true, value: { surah, ayah, lang: lang as CardLang, theme: theme as CardTheme } }
}
