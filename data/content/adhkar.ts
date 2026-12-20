/**
 * Morning, evening and after-salah adhkar — a small vetted set taken from Hisn al-Muslim (Sa‘id al-Qahtani's
 * collection of authentic adhkar). Nothing here is paraphrased: Quranic text comes from the corpus
 * (adhkar-quran.ts), the hadith texts from data/content/duas.ts (already referenced there) or from the literal
 * strings below, each with its source. Shared by the mobile app (screens/adhkar) and, later, the website.
 */
import { duaBySlug } from './duas'
import { QURAN_ADHKAR as Q } from './adhkar-quran'
import type { L } from './types'

export type AdhkarSet = 'morning' | 'evening' | 'after-salah'
export const ADHKAR_SETS: AdhkarSet[] = ['morning', 'evening', 'after-salah']

export interface Dhikr {
  id: string
  /** Arabic, with tashkeel */
  ar: string
  /** transliteration (omitted for Quran passages, where the corpus transliteration is not reliable enough to show) */
  tl?: string
  en: string
  bn: string
  /** the source, e.g. "Sahih Muslim 2723" */
  ref: string
  /** how many times it is said */
  count: number
}

export const ADHKAR_SET_INFO: Record<AdhkarSet, { title: L; when: L }> = {
  morning: { title: { en: 'Morning adhkar', bn: 'সকালের যিকির', ar: 'أذكار الصباح' }, when: { en: 'Read after Fajr.', bn: 'ফজরের পর পড়ুন।', ar: 'تُقرأ بعد صلاة الفجر.' } },
  evening: { title: { en: 'Evening adhkar', bn: 'সন্ধ্যার যিকির', ar: 'أذكار المساء' }, when: { en: 'Read after Asr or at sunset.', bn: 'আসরের পর বা সূর্যাস্তের সময় পড়ুন।', ar: 'تُقرأ بعد العصر أو عند الغروب.' } },
  'after-salah': { title: { en: 'After salah', bn: 'নামাজের পর', ar: 'أذكار بعد الصلاة' }, when: { en: 'Read after each obligatory prayer.', bn: 'প্রতি ফরজ নামাজের পর পড়ুন।', ar: 'تُقرأ بعد كل صلاة مفروضة.' } },
}

/** a hadith dua that is already in data/content/duas.ts (Arabic, transliteration, translations and source come from there) */
function fromDua(id: string, slug: string, count: number): Dhikr {
  const d = duaBySlug(slug)
  if (!d?.ar || !d.tl || !d.meaning) throw new Error(`adhkar: dua "${slug}" is missing or incomplete`)
  return { id, ar: d.ar, tl: d.tl, en: d.meaning.en, bn: d.meaning.bn, ref: d.source, count }
}

const TAHLIL_AR = 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ'

export const DHIKR: Dhikr[] = [
  { id: 'ayat-al-kursi', ar: Q.kursi.ar, en: Q.kursi.en, bn: Q.kursi.bn, ref: 'Quran 2:255 · Hisn al-Muslim', count: 1 },
  {
    id: 'three-quls',
    ar: `${Q.ikhlas.ar}\n${Q.falaq.ar}\n${Q.nas.ar}`,
    en: `${Q.ikhlas.en} ${Q.falaq.en} ${Q.nas.en}`,
    bn: `${Q.ikhlas.bn} ${Q.falaq.bn} ${Q.nas.bn}`,
    ref: 'Quran 112–114 · Sunan Abi Dawud 5082; Jami at-Tirmidhi 3575',
    count: 3,
  },
  fromDua('asbahna', 'dua-morning-asbahna', 1),
  fromDua('amsayna', 'dua-evening-amsayna', 1),
  fromDua('bika-asbahna', 'dua-allahumma-bika-asbahna', 1),
  fromDua('bika-amsayna', 'dua-allahumma-bika-amsayna', 1),
  fromDua('sayyidul-istighfar', 'sayyidul-istighfar', 1),
  fromDua('bismillahilladhi', 'dua-bismillahilladhi-la-yadurru', 3),
  // Abu Dawud 5072 / Tirmidhi 3389 (Thawban) carry the morning-and-evening practice; the x3 count is from Hisn al-Muslim 87 (isnad graded weak by some, e.g. Albani on Abu Dawud) - kept, but weaker than the others.
  fromDua('radeetu', 'radeetu-billahi-rabba', 3),
  { ...fromDua('audhu-kalimat', 'dua-for-protection', 3), ref: 'Sahih Muslim 2709; Jami at-Tirmidhi 3604' },
  {
    id: 'subhanallah-bihamdihi',
    ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    tl: 'SubhanAllahi wa bihamdih.',
    en: 'Glory is to Allah and praise is to Him.',
    bn: 'আল্লাহ পবিত্র এবং তাঁরই প্রশংসা।',
    ref: 'Sahih Muslim 2692',
    count: 100,
  },
  {
    id: 'astaghfirullah',
    ar: 'أَسْتَغْفِرُ اللَّهَ',
    tl: 'Astaghfirullah.',
    en: 'I seek forgiveness from Allah.',
    bn: 'আমি আল্লাহর কাছে ক্ষমা চাই।',
    ref: 'Sahih Muslim 591',
    count: 3,
  },
  {
    id: 'antas-salam',
    ar: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    tl: 'Allahumma antas-salam, wa minkas-salam, tabarakta ya dhal-jalali wal-ikram.',
    en: 'O Allah, You are Peace and from You comes peace. Blessed are You, O Possessor of majesty and honour.',
    bn: 'হে আল্লাহ, আপনি শান্তিস্বরূপ, আপনার কাছ থেকেই শান্তি আসে। আপনি বরকতময়, হে মহিমা ও সম্মানের অধিকারী।',
    ref: 'Sahih Muslim 591',
    count: 1,
  },
  { id: 'tasbih', ar: 'سُبْحَانَ اللَّهِ', tl: 'SubhanAllah.', en: 'Glory be to Allah.', bn: 'আল্লাহ পবিত্র।', ref: 'Sahih al-Bukhari 843; Sahih Muslim 595', count: 33 },
  { id: 'tahmid', ar: 'الْحَمْدُ لِلَّهِ', tl: 'Alhamdulillah.', en: 'All praise is for Allah.', bn: 'সমস্ত প্রশংসা আল্লাহর।', ref: 'Sahih al-Bukhari 843; Sahih Muslim 595', count: 33 },
  { id: 'takbir', ar: 'اللَّهُ أَكْبَرُ', tl: 'Allahu Akbar.', en: 'Allah is the Greatest.', bn: 'আল্লাহ সর্বমহান।', ref: 'Sahih al-Bukhari 843; Sahih Muslim 595', count: 33 },
  {
    id: 'tahlil',
    ar: TAHLIL_AR,
    tl: 'La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa ala kulli shay-in qadir.',
    en: 'None has the right to be worshipped but Allah alone, with no partner. His is the dominion and His is the praise, and He has power over all things.',
    bn: 'আল্লাহ ছাড়া কোনো ইলাহ নেই, তিনি একক, তাঁর কোনো শরিক নেই। রাজত্ব তাঁরই, প্রশংসা তাঁরই, এবং তিনি সব কিছুর ওপর ক্ষমতাবান।',
    ref: 'Sahih Muslim 597',
    count: 1,
  },
]

/** which dhikr each set contains, in reading order */
export const ADHKAR_ORDER: Record<AdhkarSet, string[]> = {
  morning: ['ayat-al-kursi', 'three-quls', 'asbahna', 'bika-asbahna', 'sayyidul-istighfar', 'bismillahilladhi', 'radeetu', 'subhanallah-bihamdihi'],
  evening: ['ayat-al-kursi', 'three-quls', 'amsayna', 'bika-amsayna', 'sayyidul-istighfar', 'bismillahilladhi', 'radeetu', 'audhu-kalimat', 'subhanallah-bihamdihi'],
  'after-salah': ['astaghfirullah', 'antas-salam', 'ayat-al-kursi', 'tasbih', 'tahmid', 'takbir', 'tahlil'],
}

const byId = new Map(DHIKR.map((d) => [d.id, d]))
export const dhikrById = (id: string) => byId.get(id)
export const adhkarFor = (set: AdhkarSet): Dhikr[] => ADHKAR_ORDER[set].map((id) => byId.get(id)!)
export const isAdhkarSet = (s: unknown): s is AdhkarSet => s === 'morning' || s === 'evening' || s === 'after-salah'
