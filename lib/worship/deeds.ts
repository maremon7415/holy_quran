/** The good deeds a user follows each day. Two are read from what the app already records; the rest are ticked by hand. */
import type { Tr } from '../i18n/t'
import type { WorshipData } from './state'

export interface Deed {
  /** field in the day log */
  field: string
  /** setting key */
  key: string
  name: Tr
  custom?: boolean
  /** filled in by the app itself */
  auto?: 'quran' | 'morning' | 'evening'
  /** where in the app it is done (same path on web and mobile) */
  href?: string
}

export const DEEDS: Deed[] = [
  { field: 'r', key: 'd:quran', auto: 'quran', href: '/quran', name: { en: 'Read the Quran', bn: 'কুরআন তিলাওয়াত', ar: 'قراءة القرآن' } },
  { field: 'b', key: 'd:morning', auto: 'morning', href: '/adhkar?set=morning', name: { en: 'Morning adhkar', bn: 'সকালের যিকির', ar: 'أذكار الصباح' } },
  { field: 'e', key: 'd:evening', auto: 'evening', href: '/adhkar?set=evening', name: { en: 'Evening adhkar', bn: 'সন্ধ্যার যিকির', ar: 'أذكار المساء' } },
  { field: 'g', key: 'd:istighfar', name: { en: 'Istighfar', bn: 'ইস্তিগফার', ar: 'الاستغفار' } },
  { field: 'p', key: 'd:salawat', name: { en: 'Salawat on the Prophet ﷺ', bn: 'দরুদ শরিফ', ar: 'الصلاة على النبي ﷺ' } },
  { field: 'c', key: 'd:charity', name: { en: 'Charity', bn: 'সদকা', ar: 'الصدقة' } },
  { field: 'k', key: 'd:kindness', name: { en: 'A kindness to family', bn: 'পরিবারের প্রতি সদাচরণ', ar: 'الإحسان إلى الأهل' } },
]
const ON_BY_DEFAULT = ['d:quran', 'd:morning', 'd:evening', 'd:istighfar']
export const MAX_CUSTOM_DEEDS = 12
export const CUSTOM_NAME_MAX = 40

export const deedOn = (s: Pick<WorshipData, 'prefs'>, d: Deed) => (d.custom ? true : ((s.prefs[d.key]?.[0] as boolean | undefined) ?? ON_BY_DEFAULT.includes(d.key)))

export function customDeeds(s: Pick<WorshipData, 'prefs'>): Deed[] {
  return Object.entries(s.prefs)
    .filter(([k, [v]]) => k.startsWith('c:') && typeof v === 'string' && v.trim() !== '')
    .map(([k, [v]]) => ({ field: `~${k.slice(2)}`, key: k, name: { en: String(v) }, custom: true }))
}
export const chosenDeeds = (s: Pick<WorshipData, 'prefs'>): Deed[] => [...DEEDS.filter((d) => deedOn(s, d)), ...customDeeds(s)]

/** what the app knows without being told */
export interface AutoDone {
  /** dates on which the reader recorded verses */
  quran: ReadonlySet<string>
  morning: ReadonlySet<string>
  evening: ReadonlySet<string>
}
export const NO_AUTO: AutoDone = { quran: new Set(), morning: new Set(), evening: new Set() }

/** `auto` = done and filled in by the app. A tick the user removed (`n`) stays removed. */
export function deedState(mark: string | undefined, d: Deed, date: string, auto: AutoDone): 'done' | 'auto' | 'open' {
  if (mark === 'y') return 'done'
  if (mark === 'n') return 'open'
  return d.auto && auto[d.auto].has(date) ? 'auto' : 'open'
}
/** the value to store when the user taps it */
export const toggledDeed = (state: 'done' | 'auto' | 'open', isAuto: boolean): string | null => (state === 'open' ? 'y' : state === 'auto' || isAuto ? 'n' : null)
