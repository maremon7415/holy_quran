/** Small constructors that keep the guide files readable. They only build plain objects (see types.ts). */
import type { Basis, Block, Item, L, Ref, Section, Step, View } from './types'

export const l = (en: string, bn: string, ar?: string): L => (ar ? { en, bn, ar } : { en, bn })

/** Sources: one or more refs, or the reason there is none (`school` / `practical`). */
type Src = Ref[] | Basis
const src = (s: Src | undefined) => (s === undefined ? {} : typeof s === 'string' ? { basis: s } : { refs: s })

export const sec = (id: string, title: L, ...blocks: Block[]): Section => ({ id, title, blocks })
export const text = (en: string, bn: string, s?: Src): Block => ({ t: 'text', body: l(en, bn), ...src(s) })
export const step = (id: string, title: L, en: string, bn: string, s: Src, extra: Pick<Step, 'duas' | 'quran'> = {}): Step => ({ id, title, body: l(en, bn), ...src(s), ...extra })
export const steps = (...items: Step[]): Block => ({ t: 'steps', items })
export const tickSteps = (...items: Step[]): Block => ({ t: 'steps', check: true, items })
export const li = (en: string, bn: string, s: Src): Item => ({ text: l(en, bn), ...src(s) })
export const list = (...items: Item[]): Block => ({ t: 'list', style: 'plain', items })
export const dos = (...items: Item[]): Block => ({ t: 'list', style: 'do', items })
export const donts = (...items: Item[]): Block => ({ t: 'list', style: 'dont', items })
export const labelled = (label: L, b: Block): Block => (b.t === 'list' ? { ...b, label } : b)
export const row = (cells: L[], s?: Src) => ({ cells, ...src(s) })
export const table = (caption: L, head: L[], ...rows: ReturnType<typeof row>[]): Block => ({ t: 'table', caption, head, rows })
export const quran = (...refs: string[]): Block => ({ t: 'quran', refs })
export const dua = (...ids: string[]): Block => ({ t: 'dua', ids })
export const note = (en: string, bn: string, s?: Src): Block => ({ t: 'note', tone: 'info', body: l(en, bn), ...src(s) })
export const care = (en: string, bn: string, s?: Src): Block => ({ t: 'note', tone: 'care', body: l(en, bn), ...src(s) })
export const view = (who: L, en: string, bn: string, s: Src): View => ({ who, view: l(en, bn), ...src(s) })
export const differ = (topic: L, ...views: View[]): Block => ({ t: 'differ', topic, views })
export const links = (...items: { href: string; icon: string; label: L }[]): Block => ({ t: 'links', items })

/* names used again and again in the `differ` blocks */
export const HANAFI = l('Hanafi', 'হানাফী', 'الحنفية')
export const OTHERS = l('Other schools', 'অন্যান্য মাযহাব', 'المذاهب الأخرى')
export const SHAFII = l('Shafi‘i', 'শাফিঈ', 'الشافعية')
export const MALIKI = l('Maliki', 'মালিকী', 'المالكية')
export const HANBALI = l('Hanbali', 'হাম্বলী', 'الحنابلة')
export const SHAFII_HANBALI = l('Shafi‘i and Hanbali', 'শাফিঈ ও হাম্বলী', 'الشافعية والحنابلة')
export const MAJORITY = l('Maliki, Shafi‘i and Hanbali', 'মালিকী, শাফিঈ ও হাম্বলী', 'المالكية والشافعية والحنابلة')

/* in-app tools */
export const tool = {
  prayerTimes: { href: '/prayer-times', icon: 'prayer', label: l('Prayer times', 'নামাজের সময়', 'مواقيت الصلاة') },
  qibla: { href: '/qibla', icon: 'qibla', label: l('Qibla', 'কিবলা', 'القبلة') },
  salah: { href: '/learn/salah', icon: 'mosque', label: l('How to pray', 'নামাজ শিক্ষা', 'تعلّم الصلاة') },
  wudu: { href: '/learn/wudu', icon: 'hands', label: l('How to make wudu', 'অজুর নিয়ম', 'الوضوء') },
  kalima: { href: '/learn/kalima', icon: 'sparkle', label: l('Six kalimas', '৬ কালেমা', 'الكلمات الست') },
  alphabet: { href: '/learn/arabic-alphabet', icon: 'read', label: l('Arabic alphabet', 'আরবি বর্ণমালা', 'الحروف العربية') },
  zakat: { href: '/zakat-calculator', icon: 'hands', label: l('Zakat calculator', 'যাকাত ক্যালকুলেটর', 'حاسبة الزكاة') },
  ramadan: { href: '/ramadan', icon: 'crescent', label: l('Sehri and iftar times', 'সেহরি ও ইফতারের সময়', 'مواعيد السحور والإفطار') },
  events: { href: '/events', icon: 'calendar', label: l('Islamic dates', 'ইসলামি দিবস', 'المناسبات الإسلامية') },
  hijri: { href: '/hijri-date', icon: 'moon', label: l('Hijri date', 'হিজরি তারিখ', 'التاريخ الهجري') },
  duas: { href: '/dua', icon: 'dua', label: l('Duas', 'দোয়া', 'الأدعية') },
  adhkar: { href: '/adhkar', icon: 'tasbih', label: l('Morning and evening adhkar', 'সকাল-সন্ধ্যার যিকির', 'أذكار الصباح والمساء') },
  names: { href: '/names-of-allah', icon: 'names', label: l('99 names of Allah', 'আল্লাহর ৯৯ নাম', 'أسماء الله الحسنى') },
  quran: { href: '/quran', icon: 'quran', label: l('Read the Quran', 'কুরআন পড়ুন', 'اقرأ القرآن') },
  hadith: { href: '/hadith', icon: 'read', label: l('Hadith library', 'হাদিস', 'الحديث') },
  masayel: { href: '/masayel', icon: 'tafsir', label: l('Masayel', 'মাসায়েল', 'المسائل') },
}
