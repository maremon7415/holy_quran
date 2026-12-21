/**
 * Which Hijri day it is for a reader, as an offset from the calculated Umm al-Qura calendar (pure, client + server safe).
 *
 * `shift` = how many days later than Umm al-Qura the reader's months begin. Umm al-Qura starts a month as soon as the
 * moon sets after the sun in Makkah, which is in most months before the crescent can be seen anywhere near (R.H. van
 * Gent, https://webspace.science.uu.nl/~gent0113/islam/ummalqura_rules.htm), so countries that wait for a local
 * sighting are usually a day behind it. It is an expectation, never an announcement: the UI always says so.
 *
 * Defaults are listed only where official announcements were checked and a day later was the usual result:
 *  - Bangladesh, India, Sri Lanka: Eid al-Fitr 1443, Ramadan and Eid al-Fitr 1447, and others, all a day later.
 *  - Pakistan: usually a day later, but the same day for Eid al-Adha 1447 (2026).
 *  - Nepal: Eid al-Fitr 1443 and 1447 (fewer sources).
 *  - Morocco: most months checked in 1443–1448 (Ministry of Habous), e.g. Muharram and Safar 1448; not Rabi al-Awwal 1448.
 * Oman, Iran, Indonesia, Malaysia and others go either way and get no default; the reader can choose.
 * Wider settings exist because they happen: Rabi al-Awwal 1447 began 26 Aug 2025 in Bangladesh (Umm al-Qura: 24 Aug),
 * and Eid al-Fitr 1443 was 1 May 2022 in Afghanistan, Mali and Niger (Umm al-Qura: 2 May).
 */
import { addDays, type Ymd } from './dates'
import { gregorianOf, hijriOf, type Hijri } from './hijri'

export type MoonShift = -1 | 0 | 1 | 2
/** what the reader chose; 'auto' follows the place */
export type MoonSetting = 'auto' | MoonShift
export const MOON_SETTINGS: readonly MoonSetting[] = ['auto', -1, 0, 1, 2]

const COUNTRY_SHIFT: Partial<Record<string, MoonShift>> = { BD: 1, IN: 1, PK: 1, LK: 1, NP: 1, MA: 1 }
/** old names are still reported by some devices */
const ZONE_COUNTRY: Partial<Record<string, string>> = {
  'Asia/Dhaka': 'BD', 'Asia/Dacca': 'BD',
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN',
  'Asia/Karachi': 'PK',
  'Asia/Colombo': 'LK',
  'Asia/Kathmandu': 'NP', 'Asia/Katmandu': 'NP',
  'Africa/Casablanca': 'MA',
}

export const isMoonShift = (v: unknown): v is MoonShift => v === -1 || v === 0 || v === 1 || v === 2
/** anything unknown (never set, or written by a newer version) reads as automatic */
export const toMoonSetting = (v: unknown): MoonSetting => (isMoonShift(v) ? v : 'auto')

/** the usual offset of a country (ISO 3166-1 alpha-2) */
export const countryMoonShift = (cc: string | null | undefined): MoonShift => (cc && COUNTRY_SHIFT[cc]) || 0
/** the usual offset of the country an IANA time zone belongs to */
export const zoneMoonShift = (tz: string | null | undefined): MoonShift => countryMoonShift(tz && ZONE_COUNTRY[tz])

/** the reader's choice, else what is usual where they are, else Umm al-Qura */
export const resolveMoonShift = (setting: unknown, tz: string | null | undefined): MoonShift => (isMoonShift(setting) ? setting : zoneMoonShift(tz))

/**
 * Hijri date of a calendar day for a reader whose months begin `shift` days later. Month lengths stay those of
 * Umm al-Qura, so the day before a local 1st is the last day (29 or 30) of the previous month, never a day 0 or 31.
 */
export const localHijri = (v: Ymd, shift: MoonShift): Hijri => hijriOf(addDays(v, -shift))

/** Calendar day on which a Hijri date falls for that reader, or null when the month has no such day. */
export function localGregorian(y: number, m: number, d: number, shift: MoonShift): Ymd | null {
  const g = gregorianOf(y, m, d)
  return g && addDays(g, shift)
}
