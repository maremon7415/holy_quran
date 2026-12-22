/** Every guide, in reading order. Pure data: shared by the web pages and the mobile app. */
import { l } from './build'
import { daily } from './daily'
import { fasting } from './fasting'
import { foundations } from './foundations'
import { hajj } from './hajj'
import { janazah } from './janazah'
import { prayerDaily } from './prayer-daily'
import { prayerOther } from './prayer-other'
import { purification } from './purification'
import { seerah } from './seerah'
import type { Guide, GuideCategory, L } from './types'

export { prophets } from './prophets'
export { guideDuas, siteDuas } from './duas'
export * from './types'

export const guideCategories: { id: GuideCategory; icon: string; name: L; blurb: L }[] = [
  { id: 'foundations', icon: 'sparkle', name: l('Foundations', 'ঈমান ও ইসলাম', 'الأساسيات'), blurb: l('What a Muslim believes and lives by.', 'একজন মুসলিম যা বিশ্বাস করেন ও মেনে চলেন।', 'ما يؤمن به المسلم ويعيش عليه') },
  { id: 'purification', icon: 'hands', name: l('Purification', 'পবিত্রতা', 'الطهارة'), blurb: l('Being ready to stand before Allah.', 'আল্লাহর সামনে দাঁড়ানোর প্রস্তুতি।', 'الاستعداد للوقوف بين يدي الله') },
  { id: 'prayer', icon: 'prayer', name: l('Prayer', 'নামাজ', 'الصلاة'), blurb: l('The five, and every prayer around them.', 'পাঁচ ওয়াক্ত এবং তার সঙ্গের সব নামাজ।', 'الصلوات الخمس وما حولها') },
  { id: 'fasting', icon: 'crescent', name: l('Fasting', 'রোজা', 'الصيام'), blurb: l('Ramadan, and the fasts of the year.', 'রমজান ও সারা বছরের রোজা।', 'رمضان وصيام السنة') },
  { id: 'hajj', icon: 'kaaba', name: l('Hajj, Umrah and qurbani', 'হজ, ওমরাহ ও কোরবানি', 'الحج والعمرة والأضحية'), blurb: l('Each step, in order, to tick off as you go.', 'প্রতিটি ধাপ ক্রম অনুযায়ী, টিক দিয়ে এগোন।', 'كل خطوة بترتيبها') },
  { id: 'daily', icon: 'sun', name: l('Daily life', 'দৈনন্দিন জীবন', 'الحياة اليومية'), blurb: l('Home, family, food, work and people.', 'ঘর, পরিবার, খাবার, কাজ ও মানুষ।', 'البيت والأسرة والعمل') },
  { id: 'janazah', icon: 'heart', name: l('Death and janazah', 'মৃত্যু ও জানাজা', 'الجنائز'), blurb: l('What to do when a loved one passes away.', 'প্রিয়জনের মৃত্যুতে যা করণীয়।', 'ما يُفعل عند فقد عزيز') },
  { id: 'stories', icon: 'lantern', name: l('Stories', 'কাহিনী', 'القصص'), blurb: l('The prophets, and the life of the last of them ﷺ.', 'নবীদের কথা এবং শেষ নবী ﷺ-এর জীবন।', 'الأنبياء وسيرة خاتمهم ﷺ') },
]

export const guides: Guide[] = [...foundations, ...purification, ...prayerDaily, ...prayerOther, ...fasting, ...hajj, ...daily, ...janazah, ...seerah]
