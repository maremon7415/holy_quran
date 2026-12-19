/** Ayah actions shared by the reader, the player and the tafsir screen (mirrors lib/reader/actions.ts). */
import { Share } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { useAppStore } from '@shared/lib/store'
import { useReader, isBtOn } from '@shared/lib/stores/reader'
import { chapters } from '@shared/lib/quran/chapters'
import { pick, num, type Lang } from '@shared/lib/i18n/t'
import type { VerseRow } from '@/data/quran-db'
import { toast } from '@/features/audio/toast'
import { haptic } from '@/lib/haptics'
import { ayahUrl } from './format'

const lang = () => ((useAppStore.getState().language as Lang) || 'en') as Lang

export const isBookmarked = (s: number, a: number) => useAppStore.getState().importantAyahs.some((x) => x.surahNumber === s && x.ayahNumber === a)

/** selector-friendly */
export const useIsBookmarked = (s: number, a: number) => useAppStore((st) => st.importantAyahs.some((x) => x.surahNumber === s && x.ayahNumber === a))

export function toggleBookmark(s: number, a: number) {
  const st = useAppStore.getState()
  const l = lang()
  const ref = `${num(l, s)}:${num(l, a)}`
  if (isBookmarked(s, a)) {
    st.removeImportantAyah(s, a)
    haptic.tap()
    toast(pick(l, { en: `Removed bookmark ${ref}`, bn: `বুকমার্ক সরানো হয়েছে ${ref}`, ar: `أُزيلت العلامة ${ref}` }), { icon: 'bookmark' })
  } else {
    st.addImportantAyah({ surahNumber: s, ayahNumber: a, tags: [] })
    toast(pick(l, { en: `Bookmarked ${ref}`, bn: `বুকমার্ক করা হয়েছে ${ref}`, ar: `حُفظت الآية ${ref}` }), { kind: 'success', icon: 'bookmark.fill' })
  }
}

/** Arabic + the translations the reader shows + reference & link — the same shape the web copies. */
export function composeAyahText(v: VerseRow) {
  const p = useReader.getState()
  const parts = [v.ar.trim()]
  if (isBtOn(p.showBt, lang()) && v.bt) parts.push(v.bt)
  if (p.showTl && v.tl) parts.push(v.tl)
  if (p.showEn) parts.push(p.enEdition === 'haleem' && v.enH ? v.enH : v.en)
  if (p.showBn && v.bn) parts.push(v.bn)
  const c = chapters[v.s - 1]
  parts.push(`— Quran ${v.s}:${v.a} (${c?.nameSimple})`, ayahUrl(v.s, v.a))
  return parts.filter(Boolean).join('\n\n')
}

export async function copyAyah(v: VerseRow) {
  try {
    await Clipboard.setStringAsync(composeAyahText(v))
    const l = lang()
    toast(pick(l, { en: `Copied ${v.s}:${v.a}`, bn: `কপি হয়েছে ${num(l, v.s)}:${num(l, v.a)}`, ar: `نُسخت الآية ${v.s}:${v.a}` }), { kind: 'success', icon: 'copy' })
  } catch {
    toast(pick(lang(), { en: 'Copy failed', bn: 'কপি করা যায়নি', ar: 'تعذّر النسخ' }), { kind: 'error' })
  }
}

export async function shareAyah(v: VerseRow) {
  const c = chapters[v.s - 1]
  try {
    await Share.share({ message: composeAyahText(v), title: `Quran ${c?.nameSimple} ${v.s}:${v.a}` })
  } catch {}
}

export async function copyText(text: string) {
  try {
    await Clipboard.setStringAsync(text)
    toast(pick(lang(), { en: 'Copied', bn: 'কপি হয়েছে', ar: 'تم النسخ' }), { kind: 'success', icon: 'copy' })
  } catch {}
}
