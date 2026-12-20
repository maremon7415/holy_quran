/**
 * "Share as image": the website renders the card PNG (GET /api/ayah-card), the app downloads it into the cache
 * directory and hands it to the OS share sheet. Any failure (offline, server error, no share target) falls back to
 * sharing the ayah as text, so the action never dead-ends.
 */
import { Directory, File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { API_URL } from '@/features/sync/config'
import type { Lang } from '@shared/lib/i18n/t'
import { CARD_THEMES, type CardTheme } from '@shared/lib/reader/card-themes'
import type { VerseRow } from '@/data/quran-db'
import { shareAyah } from './actions'

export type { CardTheme }
export const CARD_THEME_IDS = Object.keys(CARD_THEMES) as CardTheme[]
export { CARD_THEMES }
/** the card is 1080×1350 */
export const CARD_ASPECT = 1080 / 1350
/** remembered for the session so the next ayah opens on the theme you picked last */
let remembered: CardTheme = 'emerald'
export const lastCardTheme = () => remembered
export const rememberCardTheme = (t: CardTheme) => void (remembered = t)
const TIMEOUT_MS = 20_000

export const ayahCardUrl = (surah: number, ayah: number, lang: Lang, theme: CardTheme) => `${API_URL}/api/ayah-card?surah=${surah}&ayah=${ayah}&lang=${lang}&theme=${theme}`

const cardDir = () => new Directory(Paths.cache, 'ayah-cards')
const cardFile = (surah: number, ayah: number, lang: Lang, theme: CardTheme) => new File(cardDir(), `ayah-${surah}-${ayah}-${lang}-${theme}.png`)

/** Download (or reuse the cached copy of) the card PNG. Rejects on network / HTTP errors and after TIMEOUT_MS. */
export async function downloadAyahCard(surah: number, ayah: number, lang: Lang, theme: CardTheme, signal?: AbortSignal) {
  const file = cardFile(surah, ayah, lang, theme)
  if (file.exists && file.size > 1024) return file
  cardDir().create({ intermediates: true, idempotent: true })
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort('timeout'), TIMEOUT_MS)
  const onAbort = () => ctl.abort(signal?.reason)
  signal?.addEventListener('abort', onAbort)
  try {
    const out = await File.downloadFileAsync(ayahCardUrl(surah, ayah, lang, theme), file, { idempotent: true, signal: ctl.signal })
    if (!out.exists || out.size < 1024) throw new Error('empty card')
    return out
  } catch (e) {
    try {
      if (file.exists) file.delete()
    } catch {}
    throw e
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

/** 'image' when the card was handed to the share sheet; 'text' when it fell back to sharing the ayah as text. */
export async function shareAyahCard(v: VerseRow, lang: Lang, theme: CardTheme, signal?: AbortSignal): Promise<'image' | 'text'> {
  try {
    if (!(await Sharing.isAvailableAsync())) throw new Error('sharing unavailable')
    const file = await downloadAyahCard(v.s, v.a, lang, theme, signal)
    await Sharing.shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: `Quran ${v.s}:${v.a}` })
    return 'image'
  } catch {
    if (signal?.aborted) throw new Error('aborted')
    await shareAyah(v)
    return 'text'
  }
}
