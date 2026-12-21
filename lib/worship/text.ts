/** Every word of the worship tracker in the three interface languages, shared by the website and the app. */
import type { Tr } from '../i18n/t'
import { EVENT_HADITH } from '../events/hadith-refs'
import { WORSHIP_HADITH } from './hadith'
import type { FastKind } from './fasts'
import type { Kind } from './insights'
import type { Pace } from './qada'
import type { QadaKind } from './state'
import type { Prayer } from './codec'

const tr = (en: string, bn: string, ar: string): Tr => ({ en, bn, ar })
/** localises digits */
type N = (x: number | string) => string
const s = (n: number) => (n === 1 ? '' : 's')

export const PRAYER_NAME: Record<Prayer | 'jumuah', Tr> = {
  fajr: tr('Fajr', 'ফজর', 'الفجر'),
  dhuhr: tr('Dhuhr', 'যোহর', 'الظهر'),
  asr: tr('Asr', 'আসর', 'العصر'),
  maghrib: tr('Maghrib', 'মাগরিব', 'المغرب'),
  isha: tr('Isha', 'এশা', 'العشاء'),
  jumuah: tr('Jumu’ah', 'জুমা', 'الجمعة'),
}
export const QADA_NAME: Record<QadaKind, Tr> = {
  f: PRAYER_NAME.fajr, d: PRAYER_NAME.dhuhr, a: PRAYER_NAME.asr, m: PRAYER_NAME.maghrib, i: PRAYER_NAME.isha,
  w: tr('Witr', 'বিতর', 'الوتر'),
  z: tr('Fasts', 'রোজা', 'الصيام'),
}

/** how a prayer was prayed: short label under the window, and the full wording for the picker and screen readers */
export const STATUS: Record<'o' | 'j' | 'l' | 'm' | 'q', { short: Tr; long: Tr }> = {
  o: { short: tr('On time', 'ওয়াক্তে', 'في وقتها'), long: tr('Prayed on time', 'ওয়াক্তমতো পড়েছি', 'صلّيتها في وقتها') },
  j: { short: tr('Jama’ah', 'জামাতে', 'جماعة'), long: tr('In congregation', 'জামাতে পড়েছি', 'في جماعة') },
  l: { short: tr('Late', 'দেরিতে', 'متأخرة'), long: tr('Prayed late', 'দেরিতে পড়েছি', 'صلّيتها متأخرة') },
  m: { short: tr('Missed', 'ছুটে গেছে', 'فاتتني'), long: tr('Missed it', 'ছুটে গেছে', 'فاتتني') },
  q: { short: tr('To make up', 'কাজা বাকি', 'للقضاء'), long: tr('Missed, to make up', 'ছুটেছে, কাজা করব', 'فاتتني وسأقضيها') },
}

export const EXTRAS: { field: string; name: Tr; hint: Tr }[] = [
  { field: 's', name: tr('Sunnah', 'সুন্নত', 'السنن'), hint: tr('Before and after the prayers', 'ফরজের আগে ও পরে', 'قبل الصلوات وبعدها') },
  { field: 'u', name: tr('Duha', 'চাশত', 'الضحى'), hint: tr('Mid-morning', 'সকালে', 'ضحًى') },
  { field: 'w', name: tr('Witr', 'বিতর', 'الوتر'), hint: tr('After Isha', 'এশার পর', 'بعد العشاء') },
  { field: 't', name: tr('Tahajjud', 'তাহাজ্জুদ', 'التهجد'), hint: tr('In the night', 'শেষ রাতে', 'في الليل') },
]

export const FAST_NAME: Record<FastKind, Tr> = {
  ramadan: tr('Ramadan', 'রমজান', 'رمضان'),
  arafah: tr('Day of Arafah', 'আরাফার দিন', 'يوم عرفة'),
  ashura: tr('Ashura', 'আশুরা', 'عاشوراء'),
  white: tr('White days', 'আইয়ামে বীজ', 'الأيام البيض'),
  monthu: tr('Monday and Thursday', 'সোম ও বৃহস্পতিবার', 'الاثنين والخميس'),
  shawwal: tr('Six of Shawwal', 'শাওয়ালের ছয় রোজা', 'ستّ شوال'),
}

/** the hadith that speaks of each fast */
export const FAST_HADITH: Partial<Record<FastKind, { c: string; n: number; en: string; bn: string; ar: string }>> = {
  arafah: EVENT_HADITH.arafahFast, ashura: EVENT_HADITH.ashuraNinth, white: EVENT_HADITH.whiteDays, monthu: WORSHIP_HADITH.monthu, shawwal: WORSHIP_HADITH.shawwal,
}

export const PACE_NAME: Record<Pace, Tr> = {
  x1: tr('One with each prayer', 'প্রতি ওয়াক্তের সঙ্গে একটি', 'واحدة مع كل صلاة'),
  x2: tr('Two with each prayer', 'প্রতি ওয়াক্তের সঙ্গে দুটি', 'اثنتان مع كل صلاة'),
  x3: tr('Three with each prayer', 'প্রতি ওয়াক্তের সঙ্গে তিনটি', 'ثلاث مع كل صلاة'),
  d1: tr('One a day', 'দিনে একটি', 'واحدة في اليوم'),
}

export const spanText = (r: { n: number; unit: 'day' | 'month' | 'year' }, n: N): Tr => {
  const v = n(r.n)
  if (r.unit === 'day') return tr(`${v} day${s(r.n)}`, `${v} দিন`, r.n === 1 ? 'يوم واحد' : r.n === 2 ? 'يومين' : r.n <= 10 ? `${v} أيام` : `${v} يومًا`)
  if (r.unit === 'month') return tr(`${v} month${s(r.n)}`, `${v} মাস`, r.n === 1 ? 'شهر واحد' : r.n === 2 ? 'شهرين' : r.n <= 10 ? `${v} أشهر` : `${v} شهرًا`)
  return tr(`${v} year${s(r.n)}`, `${v} বছর`, r.n === 2 ? 'سنتين' : r.n > 10 ? `${v} سنة` : `${v} سنوات`)
}
export const awayText = (days: number, n: N): Tr =>
  days === 0 ? tr('Today', 'আজ', 'اليوم') : days === 1 ? tr('Tomorrow', 'আগামীকাল', 'غدًا') : tr(`In ${n(days)} days`, `${n(days)} দিন পর`, days === 2 ? 'بعد يومين' : days <= 10 ? `بعد ${n(days)} أيام` : `بعد ${n(days)} يومًا`)

export function kindText(k: Kind, n: N): Tr {
  switch (k.id) {
    case 'start': return tr('Begin with the prayer in front of you.', 'সামনের নামাজ দিয়েই শুরু করুন।', 'ابدأ بالصلاة التي أمامك.')
    case 'excused': return tr('You are excused today. Dhikr and dua are always open.', 'আজ আপনার ছাড় আছে। যিকির ও দোয়া সবসময়ই করা যায়।', 'أنتِ معذورة اليوم، وباب الذكر والدعاء مفتوح دائمًا.')
    case 'full': return tr('All five today, alhamdulillah.', 'আজ পাঁচ ওয়াক্তই হয়েছে, আলহামদুলিল্লাহ।', 'الصلوات الخمس اليوم، الحمد لله.')
    case 'return': return tr('It is good to see you back.', 'আপনাকে আবার পেয়ে ভালো লাগছে।', 'سعداء بعودتك.')
    case 'more': return tr(`${n(k.n)} more prayer${s(k.n)} this week than the week before.`, `গত সপ্তাহের চেয়ে এ সপ্তাহে ${n(k.n)} ওয়াক্ত বেশি।`, `صلوات هذا الأسبوع أكثر من الذي قبله بـ${n(k.n)}.`)
    case 'best': return tr(`${PRAYER_NAME[k.prayer].en} is your steadiest prayer: ${n(k.n)} of the last ${n(k.of)} days.`, `${PRAYER_NAME[k.prayer].bn} সবচেয়ে নিয়মিত: শেষ ${n(k.of)} দিনের ${n(k.n)} দিন।`, `${PRAYER_NAME[k.prayer].ar} أكثر صلواتك انتظامًا: ${n(k.n)} من آخر ${n(k.of)} يومًا.`)
    case 'streak': return tr(`${n(k.n)} days in a row you have come back to this.`, `টানা ${n(k.n)} দিন আপনি ধরে রেখেছেন।`, `أيامك المتتالية: ${n(k.n)}.`)
    case 'steady': return tr('A little, kept up, goes a long way.', 'অল্প হলেও নিয়মিত হলে অনেক।', 'قليلٌ دائم خيرٌ كثير.')
  }
}

export const W = {
  title: tr('My worship', 'আমার আমল', 'عبادتي'),
  today: tr('Today', 'আজ', 'اليوم'),
  backToday: tr('Back to today', 'আজকে ফিরুন', 'العودة إلى اليوم'),
  prevWeek: tr('Earlier week', 'আগের সপ্তাহ', 'الأسبوع السابق'),
  nextWeek: tr('Later week', 'পরের সপ্তাহ', 'الأسبوع التالي'),
  prevMonth: tr('Earlier month', 'আগের মাস', 'الشهر السابق'),
  nextMonth: tr('Later month', 'পরের মাস', 'الشهر التالي'),
  hint: tr('Tap a window once you have prayed. Press and hold for late, in congregation or missed.', 'নামাজ পড়ে জানালায় চাপ দিন। দেরিতে, জামাতে বা ছুটে গেলে চেপে ধরুন।', 'المس النافذة بعد أن تصلّي، واضغط مطوّلًا لتسجيل الجماعة أو التأخير أو الفوات.'),
  lateNight: tr('It is past midnight, but until Fajr this is still last night’s page, so Isha counts for it.', 'রাত বারোটা পেরিয়েছে, তবে ফজর পর্যন্ত এটি গত রাতেরই পাতা; এশা সেখানেই গণ্য হবে।', 'تجاوزنا منتصف الليل، لكن هذه صفحة البارحة حتى الفجر، فتُحسب العشاء فيها.'),
  noPlace: tr('These are typical times. Set your city for exact ones.', 'এগুলো আনুমানিক সময়। সঠিক সময়ের জন্য শহর বেছে নিন।', 'هذه أوقات تقريبية. اختر مدينتك لأوقات دقيقة.'),
  setCity: tr('Set city', 'শহর বাছুন', 'اختر المدينة'),
  howWas: (p: string): Tr => tr(`How was ${p}?`, `${p} কেমন হলো?`, `كيف كانت ${p}؟`),
  clear: tr('Clear', 'মুছুন', 'مسح'),
  notMarked: tr('Not marked', 'চিহ্ন দেওয়া হয়নি', 'غير مسجّلة'),
  opensAt: (time: string): Tr => tr(`Begins at ${time}`, `শুরু ${time}`, `تبدأ ${time}`),
  openUntil: (p: string, time: string): Tr => tr(`${p} is open until ${time}`, `${p}: ওয়াক্ত আছে ${time} পর্যন্ত`, `وقت ${p} ممتد حتى ${time}`),
  nextIs: (p: string, time: string): Tr => tr(`${p} begins at ${time}`, `${p} শুরু ${time}`, `تبدأ ${p} ${time}`),
  prayedOf: (k: number, n: N): Tr => tr(`${n(k)} of 5 prayers`, `৫ ওয়াক্তের ${n(k)}`, `${n(k)} من ${n(5)} صلوات`),
  addQada: tr('Add to make-up prayers', 'কাজায় যোগ করুন', 'أضفها إلى القضاء'),
  extras: tr('Beyond the five', 'ফরজের বাইরে', 'ما زاد على الفرائض'),
  whichDeeds: tr('Choose deeds', 'আমল বাছুন', 'اختر الأعمال'),

  excused: tr('Excused day', 'ছাড়ের দিন', 'يوم عذر'),
  excusedOn: tr('Excused. Nothing is due and nothing is counted as missed.', 'আজ ছাড়। কোনো নামাজ বাকি থাকছে না, ছুটেছে বলেও ধরা হবে না।', 'يوم عذر: لا صلاة عليكِ ولا يُحسب شيء فائتًا.'),
  excusedMark: tr('Mark as an excused day', 'ছাড়ের দিন হিসেবে রাখুন', 'سجّليه يوم عذر'),
  excusedUnmark: tr('No longer excused', 'ছাড় শেষ', 'انتهى العذر'),
  excusedAbout: tr('For menstruation and postnatal bleeding. Prayers are not owed and your days in a row are kept. A Ramadan fast is added to the fasts to make up.', 'ঋতুস্রাব ও প্রসব-পরবর্তী রক্তস্রাবের দিনের জন্য। নামাজ কাজা হয় না, ধারাবাহিকতাও ভাঙে না। রমজানের রোজা হলে কাজা রোজায় যোগ হয়।', 'لأيام الحيض والنفاس: لا قضاء للصلاة ولا تنقطع أيامك المتتالية، ويُضاف صوم رمضان إلى ما يُقضى.'),
  keepHere: tr('Keep on this device only', 'শুধু এই ডিভাইসে রাখুন', 'احتفظي بها على هذا الجهاز فقط'),
  keepHereOn: tr('Excused days are never uploaded, even when you are signed in. A backup file you export does contain them.', 'সাইন ইন থাকলেও ছাড়ের দিনগুলো আপলোড হয় না। তবে আপনি ব্যাকআপ ফাইল এক্সপোর্ট করলে তাতে থাকবে।', 'لا تُرفع أيام العذر أبدًا حتى عند تسجيل الدخول، لكنها تكون ضمن ملف النسخ الاحتياطي إن صدّرتِه.'),
  keepHereOff: tr('Excused days sync to your account, only while you are signed in with sync on. Turning this back on removes them from your account.', 'সাইন ইন ও সিঙ্ক চালু থাকলেই কেবল ছাড়ের দিনগুলো আপনার অ্যাকাউন্টে সিঙ্ক হয়। আবার চালু করলে অ্যাকাউন্ট থেকে মুছে যাবে।', 'تتزامن أيام العذر مع حسابك فقط عند تسجيل الدخول وتفعيل المزامنة. وإعادة التشغيل تزيلها من حسابك.'),

  fasting: tr('Fasting', 'রোজা', 'الصيام'),
  fastedToday: tr('Fasting today', 'আজ রোজা', 'صائم اليوم'),
  fasted: tr('Fasted', 'রোজা রেখেছি', 'صمتُ'),
  fastMakeUp: tr('Make-up fast', 'কাজা রোজা', 'صوم قضاء'),
  fastMissed: tr('Did not fast', 'রাখিনি', 'لم أصم'),
  fastToQada: tr('Make up later', 'পরে কাজা করব', 'سأقضيه'),
  fastExcused: tr('This fast is added to the ones to make up.', 'এ রোজাটি কাজা রোজায় যোগ হয়েছে।', 'أُضيف هذا اليوم إلى ما يُقضى.'),
  noFastEid: tr('Eid mubarak. There is no fasting today.', 'ঈদ মোবারক। আজ রোজা রাখা নিষেধ।', 'عيد مبارك. لا صيام اليوم.'),
  noFastTashreeq: tr('A day of Tashreeq: a day to eat and drink, not to fast.', 'আইয়ামে তাশরীক: পানাহারের দিন, রোজার নয়।', 'من أيام التشريق: أيام أكل وشرب لا صيام.'),
  comingUp: tr('Coming up', 'সামনে', 'قريبًا'),
  shawwalOf: (k: number, n: N): Tr => tr(`${n(k)} of 6 kept`, `৬টির ${n(k)}টি হয়েছে`, `${n(k)} من ${n(6)}`),
  moon: tr('Moon sighting', 'চাঁদ দেখা', 'رؤية الهلال'),
  moon0: tr('As in Saudi Arabia', 'সৌদি আরবের মতো', 'كالسعودية'),
  moon1: tr('One day later', 'এক দিন পরে', 'بعدها بيوم'),
  moonNote: tr('Hijri dates here are calculated. Your local announcement comes first.', 'এখানে হিজরি তারিখ হিসাব করে দেওয়া। আপনার এলাকার ঘোষণাই চূড়ান্ত।', 'التواريخ الهجرية هنا حسابية، والعبرة بإعلان بلدك.'),

  deeds: tr('Good deeds', 'নেক আমল', 'أعمال صالحة'),
  deedAuto: tr('filled in by the app', 'অ্যাপ নিজেই পূরণ করেছে', 'سجّله التطبيق'),
  deedOwn: tr('Add your own', 'নিজের একটি যোগ করুন', 'أضف عملًا من عندك'),
  deedPlaceholder: tr('For example: call my mother', 'যেমন: মাকে ফোন করা', 'مثلًا: الاتصال بأمي'),
  add: tr('Add', 'যোগ করুন', 'إضافة'),
  remove: tr('Remove', 'সরান', 'إزالة'),
  noDeeds: tr('Pick a few small things to keep up each day.', 'প্রতিদিন ধরে রাখার মতো ছোট কয়েকটি আমল বেছে নিন।', 'اختر أعمالًا صغيرة تداوم عليها كل يوم.'),
  few: tr('Two or three you can keep up are better than ten you cannot.', 'যা নিয়মিত পারবেন এমন দুই-তিনটিই যথেষ্ট।', 'اثنان أو ثلاثة تداوم عليها خير من عشرة تنقطع عنها.'),

  qada: tr('Make-up prayers', 'কাজা নামাজ', 'قضاء الصلوات'),
  qadaFasts: tr('Fasts to make up', 'কাজা রোজা', 'صيام القضاء'),
  qadaIntro: tr('If prayers were missed in the past, keep a quiet count here and bring it down one at a time.', 'আগে নামাজ ছুটে থাকলে এখানে হিসাব রাখুন, আর একটি একটি করে কমিয়ে আনুন।', 'إن فاتتك صلوات فيما مضى فاحفظ عددها هنا، واقضها واحدة بعد أخرى.'),
  qadaSet: tr('Set the count', 'হিসাব ঠিক করুন', 'حدّد العدد'),
  qadaEdit: tr('Edit the count', 'হিসাব বদলান', 'عدّل العدد'),
  qadaClear: tr('Nothing left to make up, alhamdulillah.', 'কোনো কাজা বাকি নেই, আলহামদুলিল্লাহ।', 'لم يبقَ شيء للقضاء، الحمد لله.'),
  qadaLeft: (k: number, n: N): Tr => tr(`prayer${s(k)} left`, 'ওয়াক্ত বাকি', k > 2 && k < 11 ? 'صلوات باقية' : 'صلاة باقية'),
  qadaPrayed: (p: string): Tr => tr(`Made up one ${p}`, `একটি ${p} কাজা পড়েছি`, `قضيتُ ${p} واحدة`),
  qadaFastDone: tr('Made up one fast', 'একটি রোজা কাজা রেখেছি', 'قضيتُ يومًا'),
  oneDay: tr('Made up a whole day', 'পুরো এক দিনের কাজা', 'قضيتُ يومًا كاملًا'),
  undo: tr('Undo', 'ফিরিয়ে নিন', 'تراجع'),
  pace: tr('Pace', 'গতি', 'الوتيرة'),
  finishes: (span: string): Tr => tr(`At this pace it is done in about ${span}.`, `এই গতিতে শেষ হতে প্রায় ${span} লাগবে।`, `بهذه الوتيرة تنتهي خلال ${span} تقريبًا.`),
  estimate: tr('Work it out', 'হিসাব করে নিন', 'احسبها'),
  estimateHelp: tr('How long were prayers missed for? A rough guess is fine.', 'কত দিন নামাজ ছুটেছে? আনুমানিক হলেই চলবে।', 'كم المدة التي فاتت فيها الصلوات؟ يكفي التقدير.'),
  years: tr('Years', 'বছর', 'السنوات'),
  months: tr('Months', 'মাস', 'الأشهر'),
  monthlyRest: tr('Days a month without prayer due', 'মাসে যত দিন নামাজ ছিল না', 'أيام في الشهر لا صلاة فيها'),
  monthlyRestHint: tr('Menstruation. Leave at 0 if it does not apply.', 'ঋতুস্রাবের দিন। প্রযোজ্য না হলে ০ রাখুন।', 'أيام الحيض. اتركيها 0 إن لم تنطبق.'),
  which: tr('Which prayers', 'কোন কোন নামাজ', 'أي الصلوات'),
  takeEstimate: (k: string): Tr => tr(`Use ${k} of each`, `প্রতিটি ${k} করে ধরুন`, `اعتمد ${k} لكل صلاة`),
  numbers: tr('Count for each', 'প্রতিটির হিসাব', 'عدد كل صلاة'),
  numbersHelp: tr('Change any number directly.', 'যেকোনো সংখ্যা সরাসরি বদলাতে পারেন।', 'يمكنك تعديل أي رقم مباشرة.'),
  save: tr('Save', 'সংরক্ষণ করুন', 'حفظ'),
  done: tr('Done', 'হয়েছে', 'تم'),
  witrToo: tr('Make up witr as well', 'বিতরও কাজা করব', 'قضاء الوتر أيضًا'),
  witrNote: tr('Hanafi scholars hold that witr is made up; others do not require it.', 'হানাফি মাযহাবে বিতরের কাজা আছে; অন্য মাযহাবে তা আবশ্যক নয়।', 'يرى الحنفية قضاء الوتر، ولا يوجبه غيرهم.'),
  askScholar: tr('Scholars differ on the details of make-up prayers, such as their order and prayers left on purpose. Please ask a scholar you trust about your own case.', 'কাজার খুঁটিনাটি নিয়ে আলেমদের মতভেদ আছে, যেমন ধারাবাহিকতা কিংবা ইচ্ছাকৃত ছেড়ে দেওয়া নামাজ। নিজের বিষয়ে বিশ্বস্ত আলেমকে জিজ্ঞেস করুন।', 'يختلف العلماء في تفاصيل القضاء، كالترتيب وما تُرك عمدًا. اسأل عالمًا تثق به عن حالتك.'),

  lookBack: tr('Looking back', 'ফিরে দেখা', 'نظرة إلى الوراء'),
  inRow: tr('days in a row', 'দিন টানা', 'أيام متتالية'),
  fullDays: tr('days with all five', 'দিন পাঁচ ওয়াক্ত', 'أيام بالخمس كاملة'),
  fastsKept: tr('fasts', 'রোজা', 'أيام صيام'),
  graceUsed: tr('One quiet day was forgiven.', 'মাঝে একটি দিন বাদ গেলেও ধারা রয়ে গেছে।', 'غُفر يوم واحد دون أن تنقطع السلسلة.'),
  each: tr('Each prayer, last 30 days', 'প্রতি ওয়াক্ত, শেষ ৩০ দিন', 'كل صلاة، آخر 30 يومًا'),
  ofDays: (a: number, b: number, n: N): Tr => tr(`${n(a)} of ${n(b)}`, `${n(b)} দিনে ${n(a)}`, `${n(a)} من ${n(b)}`),
  inJamaah: (k: number, n: N): Tr => tr(`${n(k)} in jama’ah`, `${n(k)} জামাতে`, `${n(k)} في جماعة`),
  keyNone: tr('Not marked', 'চিহ্ন নেই', 'غير مسجّل'),
  keyAll: tr('All five', 'পাঁচ ওয়াক্ত', 'الخمس كاملة'),
  keyFast: tr('Fasted', 'রোজা', 'صيام'),

  privacy: tr('Private to you', 'শুধু আপনার জন্য', 'خاص بك'),
  privacyBody: tr('This log stays on your device, and syncs to your own account only if you sign in. Nobody else sees it and nothing is compared.', 'এই হিসাব আপনার ডিভাইসে থাকে; সাইন ইন করলে কেবল আপনার নিজের অ্যাকাউন্টে সিঙ্ক হয়। আর কেউ দেখে না, কারও সঙ্গে তুলনাও হয় না।', 'يبقى هذا السجل على جهازك، ولا يتزامن إلا مع حسابك إن سجّلت الدخول. لا يراه أحد ولا يُقارن بأحد.'),
  settings: tr('Tracker settings', 'সেটিংস', 'الإعدادات'),
  clearAll: tr('Clear everything', 'সব মুছে ফেলুন', 'مسح كل شيء'),
  clearAsk: tr('Clear the whole log?', 'পুরো হিসাব মুছে ফেলবেন?', 'مسح السجل كله؟'),
  clearBody: tr('Prayers, fasts, deeds, make-up counts and excused days are removed here, and from your account at the next sync. This cannot be undone.', 'নামাজ, রোজা, আমল, কাজার হিসাব ও ছাড়ের দিন এখান থেকে মুছে যাবে, পরের সিঙ্কে আপনার অ্যাকাউন্ট থেকেও। এটি ফেরানো যাবে না।', 'ستُحذف الصلوات والصيام والأعمال والقضاء وأيام العذر من هنا، ومن حسابك عند المزامنة التالية. لا يمكن التراجع.'),
  cancel: tr('Cancel', 'বাতিল', 'إلغاء'),
  close: tr('Close', 'বন্ধ', 'إغلاق'),
  open: tr('Open', 'খুলুন', 'فتح'),
  tap: tr('Marks it as prayed. Hold for more choices.', 'পড়া হয়েছে বলে চিহ্ন দেয়। আরও বিকল্পের জন্য চেপে ধরুন।', 'يسجّلها مصلّاة. اضغط مطوّلًا لمزيد من الخيارات.'),
} as const
