/** Private ayah notes on mobile: selectors, the editor entry point and Markdown share (logic in lib/notes.ts). */
import { Share } from 'react-native'
import { useAppStore } from '@shared/lib/store'
import { hasNote, notesToMarkdown, type NoteEntry } from '@shared/lib/notes'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { pick, type Lang } from '@shared/lib/i18n/t'
import { useReaderUi } from './ui-store'

/** selector-friendly: re-renders only when this ayah's note appears / disappears */
export const useHasNote = (s: number, a: number) => useAppStore((st) => hasNote(st, s, a))

export const openNote = (s: number, a: number) => useReaderUi.getState().set({ note: { s, a } })

export async function shareNotes(notes: NoteEntry[]) {
  const lang = (useAppStore.getState().language || 'en') as Lang
  const message = notesToMarkdown(notes, {
    surahName: (n) => getChapterLite(n).nameSimple,
    title: pick(lang, { en: 'My Quran notes', bn: 'আমার কুরআন নোট', ar: 'ملاحظاتي على القرآن' }),
    date: new Date().toISOString().slice(0, 10),
  })
  try {
    await Share.share({ message, title: 'quran-notes.md' })
  } catch {
    /* dismissed */
  }
}
