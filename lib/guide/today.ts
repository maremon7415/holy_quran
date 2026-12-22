/** Which guides matter today, from the weekday, the Hijri date and the hour. Pure. */
import { l } from '../../data/guide/build'
import type { L } from '../../data/guide/types'

export interface TodayPick { slug: string; why: L }
export interface TodayInput {
  /** 0 = Sunday */
  weekday: number
  hour: number
  hijri: { m: number; d: number }
}

/** Seasonal guides first, then the weekday, then the time of day. Always returns `limit` different guides. */
export function todayGuides({ weekday, hour, hijri: { m, d } }: TodayInput, limit = 3): TodayPick[] {
  const out: TodayPick[] = []
  const add = (slug: string, en: string, bn: string, ar: string) => { if (!out.some((x) => x.slug === slug)) out.push({ slug, why: l(en, bn, ar) }) }

  if (m === 8 && d >= 15) add('fasting', 'Ramadan is near', 'রমজান কাছে এসেছে', 'اقترب رمضان')
  if (m === 9) {
    if (d >= 18) add('itikaf', 'The last ten nights', 'শেষ দশ রাত', 'العشر الأواخر')
    if (d >= 24) add('fitra', 'Due before the Eid prayer', 'ঈদের নামাজের আগে আদায় করুন', 'تُخرج قبل صلاة العيد')
    if (d >= 28) add('eid-prayer', 'Eid is close', 'ঈদ সামনে', 'اقترب العيد')
    add('fasting', 'Ramadan', 'রমজান', 'رمضان')
    add('tarawih', 'Tonight, after Isha', 'আজ রাতে, এশার পর', 'الليلة بعد العشاء')
  }
  if (m === 10 && d === 1) add('eid-prayer', 'Eid al-Fitr', 'ঈদুল ফিতর', 'عيد الفطر')
  if (m === 10 && d > 1) add('voluntary-fasts', 'Six fasts of Shawwal', 'শাওয়ালের ছয় রোজা', 'ست من شوال')
  if (m === 12 && d <= 13) {
    if (d === 8 || d === 9) add('voluntary-fasts', 'The fast of Arafah', 'আরাফার রোজা', 'صيام يوم عرفة')
    if (d === 9 || d === 10) add('eid-prayer', 'Eid al-Adha', 'ঈদুল আযহা', 'عيد الأضحى')
    add('qurbani', 'The days of qurbani', 'কোরবানির দিনগুলো', 'أيام الأضحية')
    add('hajj', 'The days of Hajj', 'হজের দিনগুলো', 'أيام الحج')
  }
  if (m === 1 && d >= 8 && d <= 11) add('voluntary-fasts', 'The fast of Ashura', 'আশুরার রোজা', 'صيام عاشوراء')

  if (weekday === 5) add('friday', 'It is Friday', 'আজ জুমার দিন', 'اليوم الجمعة')
  if (weekday === 4 && hour >= 16) add('friday', 'Tomorrow is Friday', 'আগামীকাল জুমা', 'غدًا الجمعة')
  if (m !== 9 && !(m === 12 && d >= 10 && d <= 13) && !(m === 10 && d === 1)) {
    if (d >= 12 && d <= 15) add('voluntary-fasts', 'The white days of the month', 'আইয়ামে বীযের রোজা', 'الأيام البيض')
    if (weekday === 1 || weekday === 4) add('voluntary-fasts', 'A day the Prophet ﷺ fasted', 'রাসূল ﷺ এই দিনে রোজা রাখতেন', 'يوم كان النبي ﷺ يصومه')
    if (weekday === 0 || weekday === 3) add('voluntary-fasts', 'Tomorrow is a sunnah fast', 'আগামীকাল সুন্নত রোজা', 'غدًا صيام سنّة')
  }

  if (hour >= 6 && hour < 12) add('duha', 'The morning prayer of duha', 'সকালের চাশতের নামাজ', 'صلاة الضحى')
  if (hour >= 18 && hour < 23) add('witr', 'Before you sleep', 'ঘুমানোর আগে', 'قبل النوم')
  if (hour >= 23 || hour < 5) add('tahajjud', 'The last part of the night', 'রাতের শেষ ভাগ', 'آخر الليل')
  add('daily-sunnahs', 'From waking to sleeping', 'জাগা থেকে ঘুম পর্যন্ত', 'من الاستيقاظ إلى النوم')
  add('daily-prayers', 'The day in rak‘ahs', 'দিনের সব রাকআত', 'ركعات اليوم')
  add('food', 'At every meal', 'প্রতি বেলায়', 'عند كل طعام')
  return out.slice(0, limit)
}
