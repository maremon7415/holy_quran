'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { effectiveComfort, migrateReaderState, LINE_SPACING_DEFAULT } from '../reader/comfort'

export type ArabicFont = 'amiri-quran' | 'scheherazade' | 'noto-naskh' | 'indopak'
export type ReadingMode = 'translation' | 'reading'

export interface ReaderPrefs {
  showEn: boolean
  showBn: boolean
  showTl: boolean
  /** Bangla uccharon (auto-generated pronunciation guide). null = automatic: on when the UI language is Bangla */
  showBt: boolean | null
  /** extra translations from the Quran.com catalogue (resource ids), shown under each ayah */
  extraTr: number[]
  /** which English translation: Saheeh International or Abdel Haleem */
  enEdition: 'sahih' | 'haleem'
  arabicFont: ArabicFont
  arabicSize: number // px
  transSize: number // px
  /** line-height multiplier (0.9 – 1.6). Optional in old persisted/synced state; default 1 */
  lineSpacing?: number
  /** "Large text / easy-read": bigger translation, more line spacing. Optional in old state; default false */
  easyRead?: boolean
  tajweed: boolean
  wordByWord: boolean
  wbwLang: 'en' | 'bn'
  mode: ReadingMode
  reciterId: number // quran.com recitation id
  autoScroll: boolean
  repeatAyah: number // times each ayah repeats (1 = no repeat)
  playbackRate: number
}

interface ReaderStore extends ReaderPrefs {
  set: (p: Partial<ReaderPrefs>) => void
  reset: () => void
}

export const defaultReaderPrefs: ReaderPrefs = {
  showEn: true,
  showBn: true,
  showTl: false,
  showBt: null,
  extraTr: [],
  enEdition: 'sahih',
  arabicFont: 'amiri-quran',
  arabicSize: 34,
  transSize: 17,
  // lineSpacing / easyRead are deliberately absent: they're optional and clamped on read, and leaving them
  // out keeps an upgraded device's synced hash unchanged so it can't win LWW over another device's newer prefs
  tajweed: false,
  wordByWord: false,
  wbwLang: 'en',
  mode: 'translation',
  reciterId: 7,
  autoScroll: true,
  repeatAyah: 1,
  playbackRate: 1,
}

export const READER_STORAGE_KEY = 'noor-reader'

export const useReader = create<ReaderStore>()(
  persist(
    (set) => ({
      ...defaultReaderPrefs,
      set: (p) => set(p),
      reset: () => set({ ...defaultReaderPrefs, lineSpacing: undefined, easyRead: undefined }),
    }),
    { name: READER_STORAGE_KEY, version: 2, migrate: (state) => migrateReaderState(state) as unknown as ReaderStore }
  )
)

export const arabicFontVar: Record<ArabicFont, string> = {
  'amiri-quran': 'var(--font-amiri-quran)',
  scheherazade: 'var(--font-scheherazade)',
  'noto-naskh': 'var(--font-noto-naskh)',
  indopak: 'var(--font-lateef)',
}

/** Mirror prefs to <html> so CSS (and the pre-paint script) can drive visibility. */
export function applyReaderPrefsToDocument(p: Pick<ReaderPrefs, 'showEn' | 'showBn' | 'showTl' | 'arabicFont' | 'arabicSize' | 'transSize' | 'tajweed'> & Partial<Pick<ReaderPrefs, 'showBt' | 'lineSpacing' | 'easyRead'>>) {
  const el = document.documentElement
  el.dataset.showBt = btAttr(p.showBt)
  el.dataset.showEn = p.showEn ? '1' : '0'
  el.dataset.showBn = p.showBn ? '1' : '0'
  el.dataset.showTl = p.showTl ? '1' : '0'
  el.style.setProperty('--font-quran', arabicFontVar[p.arabicFont])
  const c = effectiveComfort(p)
  el.style.setProperty('--quran-size', `${c.arabicSize}px`)
  el.style.setProperty('--trans-size', `${c.transSize}px`)
  el.style.setProperty('--line-scale', String(c.lineScale))
  el.dataset.easyRead = p.easyRead ? '1' : '0'
  el.classList.toggle('tajweed-on', p.tajweed)
}

/** html[data-show-bt]: '1' | '0' | 'auto' (auto = visible when html[data-lang='bn'], see app/reader.css) */
export const btAttr = (v: boolean | null | undefined) => (v == null ? 'auto' : v ? '1' : '0')

/** Effective uccharon visibility for UI controls. */
export const isBtOn = (v: boolean | null, lang: string) => (v == null ? lang === 'bn' : v)

/** Inline script (runs before paint) – keeps SSR HTML complete but hides unwanted translations without flashing. */
export const readerPrefsScript = `(function(){try{var s=JSON.parse(localStorage.getItem('${READER_STORAGE_KEY}')||'{}').state||{};var d=document.documentElement;var f={'amiri-quran':'var(--font-amiri-quran)',scheherazade:'var(--font-scheherazade)','noto-naskh':'var(--font-noto-naskh)',indopak:'var(--font-lateef)'};d.dataset.showEn=s.showEn===false?'0':'1';d.dataset.showBn=s.showBn===false?'0':'1';d.dataset.showTl=s.showTl?'1':'0';d.dataset.showBt=s.showBt==null?'auto':s.showBt?'1':'0';d.dataset.readerMode=s.mode||'translation';d.dataset.enEd=s.enEdition||'sahih';if(s.arabicFont)d.style.setProperty('--font-quran',f[s.arabicFont]||'');var e=s.easyRead===true,ls=typeof s.lineSpacing==='number'&&isFinite(s.lineSpacing)?Math.round(Math.min(1.6,Math.max(0.9,s.lineSpacing))*10)/10:1;d.dataset.easyRead=e?'1':'0';d.style.setProperty('--line-scale',String(e?Math.min(1.8,Math.round((ls+0.2)*10)/10):ls));if(s.arabicSize)d.style.setProperty('--quran-size',(e?Math.min(64,Math.round(s.arabicSize*1.1)):s.arabicSize)+'px');if(s.transSize)d.style.setProperty('--trans-size',(e?Math.min(34,Math.round(s.transSize*1.25)):s.transSize)+'px');if(s.tajweed)d.classList.add('tajweed-on');var a=JSON.parse(localStorage.getItem('quran-store')||'{}').state||{};if(a.language){d.lang=a.language;d.dataset.lang=a.language}}catch(e){}})();`
