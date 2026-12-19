import type { Tr } from '@shared/lib/i18n/t'

export interface TasbihStep {
  ar: string
  tr: string
  en: string
  bn: string
  target: number
}
export interface TasbihPreset {
  id: string
  name: Tr
  steps: TasbihStep[]
}

const S = {
  sub: { ar: 'سُبْحَانَ ٱللَّٰهِ', tr: 'SubhanAllah', en: 'Glory be to Allah', bn: 'আল্লাহ পবিত্র ও মহান' },
  ham: { ar: 'ٱلْحَمْدُ لِلَّٰهِ', tr: 'Alhamdulillah', en: 'All praise is for Allah', bn: 'সমস্ত প্রশংসা আল্লাহর' },
  akb: { ar: 'ٱللَّٰهُ أَكْبَرُ', tr: 'Allahu Akbar', en: 'Allah is the Greatest', bn: 'আল্লাহ সর্বমহান' },
}

/** Same ids as the web (components/dhikr) so progress syncs through the shared `useDhikr` store. */
export const PRESETS: TasbihPreset[] = [
  { id: 'fatima', name: { en: 'Tasbih Fatima', bn: 'তাসবিহে ফাতিমা', ar: 'تسبيح فاطمة' }, steps: [{ ...S.sub, target: 33 }, { ...S.ham, target: 33 }, { ...S.akb, target: 34 }] },
  { id: 'subhanallah', name: { en: 'SubhanAllah', bn: 'সুবহানাল্লাহ', ar: 'سبحان الله' }, steps: [{ ...S.sub, target: 33 }] },
  { id: 'alhamdulillah', name: { en: 'Alhamdulillah', bn: 'আলহামদুলিল্লাহ', ar: 'الحمد لله' }, steps: [{ ...S.ham, target: 33 }] },
  { id: 'allahuakbar', name: { en: 'Allahu Akbar', bn: 'আল্লাহু আকবার', ar: 'الله أكبر' }, steps: [{ ...S.akb, target: 34 }] },
  { id: 'astaghfirullah', name: { en: 'Astaghfirullah', bn: 'আস্তাগফিরুল্লাহ', ar: 'أستغفر الله' }, steps: [{ ar: 'أَسْتَغْفِرُ ٱللَّٰهَ', tr: 'Astaghfirullah', en: 'I seek forgiveness from Allah', bn: 'আমি আল্লাহর কাছে ক্ষমা চাই', target: 100 }] },
  { id: 'salawat', name: { en: 'Salawat', bn: 'দরুদ', ar: 'الصلاة على النبي' }, steps: [{ ar: 'ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', tr: 'Allahumma salli ala Muhammad', en: 'O Allah, send blessings upon Muhammad ﷺ', bn: 'হে আল্লাহ, মুহাম্মদ ﷺ-এর উপর রহমত বর্ষণ করুন', target: 100 }] },
  { id: 'tahlil', name: { en: 'La ilaha illallah', bn: 'লা ইলাহা ইল্লাল্লাহ', ar: 'لا إله إلا الله' }, steps: [{ ar: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', tr: 'La ilaha illallah', en: 'There is no god but Allah', bn: 'আল্লাহ ছাড়া কোনো ইলাহ নেই', target: 100 }] },
]

export const TARGETS = [33, 99, 100, 0] as const
