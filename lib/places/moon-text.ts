/** Words of the "Hijri date" setting, shared by the website and the app. */
import type { Tr } from '../i18n/t'
import type { MoonSetting, MoonShift } from './moon'

const tr = (en: string, bn: string, ar: string): Tr => ({ en, bn, ar })

export const MOON = {
  title: tr('Hijri date', 'হিজরি তারিখ', 'التاريخ الهجري'),
  note: tr(
    'Hijri dates are calculated in advance, but months begin with the sighting of the moon. If your calendar shows another day, change it here. Your local announcement always comes first.',
    'হিজরি তারিখ আগে থেকে হিসাব করা, কিন্তু মাস শুরু হয় চাঁদ দেখে। আপনার ক্যালেন্ডারের সঙ্গে না মিললে এখানে বদলে নিন। আপনার এলাকার ঘোষণাই চূড়ান্ত।',
    'التواريخ الهجرية محسوبة مسبقًا، أما الشهر فيبدأ برؤية الهلال. إن اختلف تقويم بلدك فغيّره هنا، والعبرة دائمًا بإعلان بلدك.',
  ),
  today: tr('Today', 'আজ', 'اليوم'),
  expected: tr('Expected where you are', 'আপনার এলাকায় সম্ভাব্য', 'المتوقع في بلدك'),
  change: tr('Change', 'বদলান', 'تغيير'),
}

export const MOON_SHIFT_TEXT: Record<`${MoonShift}`, Tr> = {
  '-1': tr('One day earlier', 'এক দিন আগে', 'قبلها بيوم'),
  '0': tr('As in Saudi Arabia', 'সৌদি আরবের মতো', 'كالسعودية'),
  '1': tr('One day later', 'এক দিন পরে', 'بعدها بيوم'),
  '2': tr('Two days later', 'দুই দিন পরে', 'بعدها بيومين'),
}
export const moonSettingText = (s: MoonSetting): Tr => (s === 'auto' ? tr('Automatic', 'স্বয়ংক্রিয়', 'تلقائي') : MOON_SHIFT_TEXT[`${s}`])

/** which day the dates below follow, for the note under a calendar or a list */
export const moonBasis = (shift: MoonShift): Tr =>
  shift === 0
    ? tr('Dates follow the Umm al-Qura calendar of Saudi Arabia.', 'তারিখ সৌদি আরবের উম্মুল কুরা ক্যালেন্ডার অনুযায়ী।', 'التواريخ وفق تقويم أم القرى في السعودية.')
    : {
        '-1': tr('Dates are one day before the Umm al-Qura calendar of Saudi Arabia.', 'তারিখ সৌদি আরবের উম্মুল কুরা ক্যালেন্ডারের এক দিন আগে।', 'التواريخ قبل تقويم أم القرى في السعودية بيوم.'),
        '1': tr('Dates are one day after the Umm al-Qura calendar of Saudi Arabia, as is usual with a local moon sighting.', 'তারিখ সৌদি আরবের উম্মুল কুরা ক্যালেন্ডারের এক দিন পরে, স্থানীয়ভাবে চাঁদ দেখলে সাধারণত যেমন হয়।', 'التواريخ بعد تقويم أم القرى في السعودية بيوم، كما هو المعتاد عند الرؤية المحلية.'),
        '2': tr('Dates are two days after the Umm al-Qura calendar of Saudi Arabia.', 'তারিখ সৌদি আরবের উম্মুল কুরা ক্যালেন্ডারের দুই দিন পরে।', 'التواريخ بعد تقويم أم القرى في السعودية بيومين.'),
      }[`${shift}`]
