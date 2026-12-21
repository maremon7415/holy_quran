// Hadith quoted in the worship tracker. No imports: scripts/verify-hadith-sources.mjs reads this file directly and checks
// each Arabic keyword (`kw`) against the open hadith corpus at exactly that number (Muslim: Fu'ad 'Abd al-Baqi).
export interface WorshipHadith {
  id: string
  c: 'bukhari' | 'muslim' | 'tirmidhi'
  n: number
  kw: string
  /** Faithful short summary, not a verbatim quote */
  en: string
  bn: string
  ar: string
}

export const WORSHIP_HADITH: Record<'constant' | 'excused' | 'shawwal' | 'monthu', WorshipHadith> = {
  constant: {
    id: 'constant', c: 'bukhari', n: 6465, kw: 'ادومها وان قل',
    en: 'The Prophet ﷺ was asked which deeds Allah loves most. He said: “The most constant, even if they are few.”',
    bn: 'নবী ﷺ-কে জিজ্ঞেস করা হলো, আল্লাহর কাছে সবচেয়ে প্রিয় আমল কোনটি? তিনি বললেন: “যা নিয়মিত করা হয়, যদিও তা অল্প হয়।”',
    ar: 'سُئل النبي ﷺ: أيُّ الأعمال أحبُّ إلى الله؟ قال: «أدومُها وإن قلَّ».',
  },
  excused: {
    id: 'excused', c: 'muslim', n: 335, kw: 'فنومر بقضاء الصوم ولا نومر بقضاء الصلاه',
    en: 'Aisha (may Allah be pleased with her) said of menstruation: “We were told to make up the fasts, and we were not told to make up the prayers.”',
    bn: 'ঋতুস্রাব সম্পর্কে আয়িশা (রা.) বলেন: “আমাদের রোজা কাজা করতে বলা হতো, নামাজ কাজা করতে বলা হতো না।”',
    ar: 'قالت عائشة رضي الله عنها: «كان يصيبنا ذلك فنُؤمر بقضاء الصوم ولا نُؤمر بقضاء الصلاة».',
  },
  shawwal: {
    id: 'shawwal', c: 'muslim', n: 1164, kw: 'من صام رمضان ثم اتبعه ستا من شوال كان كصيام الدهر',
    en: 'The Prophet ﷺ said: “Whoever fasts Ramadan and follows it with six days of Shawwal, it is like perpetual fasting.”',
    bn: 'নবী ﷺ বলেছেন: “যে রমজানের রোজা রাখল, এরপর শাওয়ালে ছয়টি রোজা রাখল, তা যেন সবসময় রোজা রাখার মতো।”',
    ar: 'قال النبي ﷺ: «من صام رمضان ثم أتبعه ستًّا من شوال كان كصيام الدهر».',
  },
  monthu: {
    id: 'monthu', c: 'tirmidhi', n: 747, kw: 'تعرض الاعمال يوم الاثنين والخميس',
    en: 'The Prophet ﷺ said: “Deeds are presented on Monday and Thursday, and I love that my deeds be presented while I am fasting.”',
    bn: 'নবী ﷺ বলেছেন: “সোমবার ও বৃহস্পতিবার আমল পেশ করা হয়; আমি পছন্দ করি, রোজা থাকা অবস্থায় আমার আমল পেশ করা হোক।”',
    ar: 'قال النبي ﷺ: «تُعرض الأعمال يوم الاثنين والخميس، فأحبُّ أن يُعرض عملي وأنا صائم».',
  },
}
const BOOK = { bukhari: { en: 'Sahih al-Bukhari', bn: 'সহীহ বুখারী', ar: 'صحيح البخاري' }, muslim: { en: 'Sahih Muslim', bn: 'সহীহ মুসলিম', ar: 'صحيح مسلم' }, tirmidhi: { en: 'Jami at-Tirmidhi', bn: 'জামে তিরমিযী', ar: 'جامع الترمذي' } }
export const hadithRef = (h: { c: string; n: number }) => ({ book: BOOK[h.c as keyof typeof BOOK], href: `/hadith/${h.c}/${h.n}` })
