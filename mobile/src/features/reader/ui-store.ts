/** Transient reader UI state (never persisted): sheets, the glow on a deep-linked ayah, the ayah in view. */
import { create } from 'zustand'
import type { VerseRow } from '@/data/quran-db'

interface ReaderUi {
  /** ayah key that glows briefly (deep link, "go to ayah") */
  flash: string | null
  flashNonce: number
  /** long-pressed ayah → action sheet */
  actions: VerseRow | null
  /** word-by-word sheet for one ayah */
  words: VerseRow | null
  /** private note editor for one ayah */
  note: { s: number; a: number } | null
  settings: boolean
  /** first ayah in the reading band */
  inView: { key: string; j: number; p: number } | null
  setFlash: (key: string | null) => void
  set: (p: Partial<Pick<ReaderUi, 'actions' | 'words' | 'note' | 'settings' | 'inView'>>) => void
}

export const useReaderUi = create<ReaderUi>((set) => ({
  flash: null,
  flashNonce: 0,
  actions: null,
  words: null,
  note: null,
  settings: false,
  inView: null,
  setFlash: (flash) => set((s) => ({ flash, flashNonce: s.flashNonce + 1 })),
  set: (p) => set(p),
}))
