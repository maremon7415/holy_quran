/** Masayel (fiqh Q&A) shared by the website and the mobile app. Data: public/data/masayel.json. Pure: no DOM / server imports. */
import type { Lang } from '@/lib/i18n/t'

export interface Masala { id: string; category: string; question: { en: string; bn: string }; answer: { en: string; bn: string }; reference: string }

export const CAT_BN: Record<string, string> = { Salah: 'নামাজ', Tahara: 'পবিত্রতা', Sawm: 'রোজা', Zakat: 'যাকাত', Hajj: 'হজ্জ' }
export const CAT_AR: Record<string, string> = { Salah: 'الصلاة', Tahara: 'الطهارة', Sawm: 'الصيام', Zakat: 'الزكاة', Hajj: 'الحج' }

export const categoryLabel = (cat: string, lang: Lang) => (lang === 'bn' ? CAT_BN[cat] ?? cat : lang === 'ar' ? CAT_AR[cat] ?? cat : cat)

/** Ordered unique categories of a list. */
export const masayelCategories = (items: Masala[]) => Array.from(new Set(items.map((i) => i.category)))

/** Case-insensitive search over questions, answers (both languages), reference and category, optionally within one category. */
export function filterMasayel(items: Masala[], query: string, category = 'All') {
  const s = query.trim().toLowerCase()
  return items.filter((m) => (category === 'All' || m.category === category) && (!s || [m.question.en, m.answer.en, m.question.bn, m.answer.bn, m.reference, m.category, CAT_BN[m.category] ?? '', CAT_AR[m.category] ?? ''].some((x) => x.toLowerCase().includes(s))))
}

/** Plain-text form for copy / share. */
export const masalaText = (m: Masala, lang: Lang) => {
  const l = lang === 'bn' ? 'bn' : 'en'
  return [m.question[l], m.answer[l], `— ${m.reference}`].join('\n\n')
}
