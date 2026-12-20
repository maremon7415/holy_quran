/**
 * What the home-screen widgets, the Live Activity and Siri show — built from the same prayer schedule
 * (lib/prayer/times.ts computeSchedule) and the same curated "Ayah of the day" as the app's screens.
 *
 * Pure: no React, no expo imports — unit-tested from the repo root (tests/unit/mobile-native-model.test.ts).
 * The widget extensions cannot run app code, so everything they display (strings already localised,
 * colours already resolved) is precomputed here and handed over as plain JSON props.
 */
import { REMINDER_NAMES, dayParts, type DayTimes, type PrayerKey, type ReminderKey } from '@shared/lib/prayer/times'
import { fmtHijri, hijriOf } from '@shared/lib/places/hijri'
import { curatedAyahKeys, getFamousAyah } from '@shared/lib/reader/famous'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { palettes, type ThemeName, type ThemePref } from '../../theme/palettes'
import { ayahUrl, prayerUrl } from './links'

export type Lang = 'en' | 'bn' | 'ar'

/** sunrise is a time marker, not a prayer — but the app's hero counts down to it, so the widgets do too */
export const WIDGET_KEYS: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
export const FARD_KEYS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
const MIN = 60_000
/** "starting soon" treatment (gold) this long before a prayer */
export const SOON_MIN = 30

// ───────────────────────────── colours ─────────────────────────────

export interface WidgetColors {
  dark: boolean
  bg: string
  card: string
  fg: string
  muted: string
  primary: string
  gold: string
  goldSoft: string
  arabic: string
  border: string
  /** the green hero gradient (top → bottom) the Prayer and Home screens use */
  hero: [string, string, string]
  /** text on the hero: white, the gold `#f6dc90` and a solid "72 % white" (widgets get no alpha blending on Android) */
  heroFg: string
  heroGold: string
  heroMuted: string
  heroTrack: string
}

const hex = (h: string) => {
  const s = h.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16))
}
/** solid mix of two #rrggbb colours (t = share of `a`) */
export function mix(a: string, b: string, t: number) {
  const A = hex(a)
  const B = hex(b)
  return `#${A.map((v, i) => Math.round(v * t + B[i] * (1 - t)).toString(16).padStart(2, '0')).join('')}`
}

export function widgetColors(name: ThemeName): WidgetColors {
  const p = palettes[name]
  return {
    dark: p.dark,
    bg: p.background,
    card: p.card,
    fg: p.foreground,
    muted: p.mutedForeground,
    primary: p.primary,
    gold: p.gold,
    goldSoft: p.goldSoft,
    arabic: p.arabic,
    border: p.border,
    hero: p.hero,
    heroFg: '#ffffff',
    heroGold: '#f6dc90',
    heroMuted: mix('#ffffff', p.hero[1], 0.72),
    heroTrack: mix('#ffffff', p.hero[1], 0.2),
  }
}

const LIGHT: ThemeName[] = ['light', 'sand', 'paper']
/** The widgets follow the system appearance like the app does on "Automatic", using the user's chosen light/dark palettes. */
export function widgetPalettes(pref: ThemePref, systemLight: ThemeName, systemDark: ThemeName) {
  const light = pref !== 'system' && LIGHT.includes(pref) ? pref : systemLight
  const dark = pref !== 'system' && !LIGHT.includes(pref) ? pref : systemDark
  return { light: widgetColors(light), dark: widgetColors(dark) }
}

// ───────────────────────────── formatting ─────────────────────────────

const BN = '০১২৩৪৫৬৭৮৯'
const AR = '٠١٢٣٤٥٦٧٨٩'
export const digits = (s: string, lang: Lang) => (lang === 'bn' ? s.replace(/\d/g, (d) => BN[+d]) : lang === 'ar' ? s.replace(/\d/g, (d) => AR[+d]) : s)

/** "3:42 PM" / "৩:৪২ পিএম" / "٣:٤٢ م" in the location's time zone */
export function clock(ms: number, tz: string | null, lang: Lang, withSuffix = true) {
  const s = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz ?? undefined }).format(ms).replace(/\u202f|\u00a0/g, ' ')
  const bare = s.replace(/\s?(AM|PM)$/i, '')
  const pm = /PM$/i.test(s)
  if (!withSuffix) return digits(bare, lang)
  if (lang === 'bn') return `${digits(bare, lang)} ${pm ? 'পিএম' : 'এএম'}`
  if (lang === 'ar') return `${digits(bare, lang)} ${pm ? 'م' : 'ص'}`
  return s
}

const LOCALE: Record<Lang, string> = { en: 'en-GB', bn: 'bn-BD', ar: 'ar' }
/** "Fri 19 Dec" in the UI language */
export function dayLabel(ms: number, tz: string | null, lang: Lang) {
  try {
    return new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz ?? undefined }).format(ms)
  } catch {
    return new Date(ms).toDateString()
  }
}

export const hijriLabel = (ms: number, tz: string | null, lang: Lang) => fmtHijri(hijriOf(dayParts(ms, tz)), lang)

const ymdKey = (ms: number, tz: string | null) => {
  const { y, m, d } = dayParts(ms, tz)
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** first instant after `after` at which the calendar day in `tz` changes (binary search, minute precision) */
export function nextMidnight(after: number, tz: string | null) {
  const start = ymdKey(after, tz)
  let lo = after
  let hi = after + 26 * 3600_000 // DST-safe upper bound
  if (ymdKey(hi, tz) === start) return hi
  while (hi - lo > MIN) {
    const mid = Math.floor((lo + hi) / 2)
    if (ymdKey(mid, tz) === start) lo = mid
    else hi = mid
  }
  // day boundaries fall on whole minutes and lo < boundary <= hi < boundary + 1 min, so flooring finds it exactly
  return Math.floor(hi / MIN) * MIN
}

// ───────────────────────────── prayer widget ─────────────────────────────

export interface Slot {
  key: ReminderKey
  name: string
  time: string
  at: number
}

export interface PrayerLabels {
  next: string
  soon: string
  now: string
  until: string
  left: string
  noLocation: string
  noLocationHint: string
  stale: string
  title: string
}

export interface PrayerWidgetProps {
  v: 1
  state: 'ok' | 'stale' | 'noLocation'
  lang: Lang
  rtl: boolean
  city: string
  date: string
  hijri: string
  /** the upcoming time (fajr…isha or sunrise) */
  next: Slot | null
  /** the time whose period is running now (start of the progress bar) */
  prev: Slot | null
  /** within SOON_MIN of `next` */
  soon: boolean
  /** today's five prayers (location calendar day), for the medium / rectangular layouts */
  row: (Slot & { past: boolean; isNext: boolean })[]
  /** every upcoming slot — Android has no timelines, so its widget picks "next" at render time from these */
  upcoming: Slot[]
  t: PrayerLabels
  colors: { light: WidgetColors; dark: WidgetColors }
  url: string
}

export function prayerLabels(lang: Lang): PrayerLabels {
  const L = {
    next: { en: 'Next prayer', bn: 'পরবর্তী নামাজ', ar: 'الصلاة القادمة' },
    soon: { en: 'Starting soon', bn: 'শীঘ্রই শুরু', ar: 'تبدأ قريبًا' },
    now: { en: 'It’s time', bn: 'সময় হয়েছে', ar: 'حان الوقت' },
    until: { en: 'until', bn: 'বাকি', ar: 'حتى' },
    left: { en: 'left', bn: 'বাকি', ar: 'متبقٍ' },
    noLocation: { en: 'Set your location', bn: 'লোকেশন সেট করুন', ar: 'حدّد موقعك' },
    noLocationHint: { en: 'Open Noor Quran to see prayer times here.', bn: 'নামাজের সময় দেখতে নূর কুরআন খুলুন।', ar: 'افتح نور القرآن لعرض أوقات الصلاة هنا.' },
    stale: { en: 'Open Noor Quran to refresh', bn: 'হালনাগাদ করতে অ্যাপ খুলুন', ar: 'افتح التطبيق للتحديث' },
    title: { en: 'Prayer times', bn: 'নামাজের সময়', ar: 'أوقات الصلاة' },
  }
  return Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v[lang]])) as unknown as PrayerLabels
}

const labelKey = (day: DayTimes, k: PrayerKey): ReminderKey => (k === 'dhuhr' && day.friday ? 'jumuah' : k)

/** every widget slot (fajr, sunrise, dhuhr/jumu'ah, asr, maghrib, isha) of the given days, in time order */
export function slotsOf(days: DayTimes[], tz: string | null, lang: Lang, keys: PrayerKey[] = WIDGET_KEYS): Slot[] {
  return days
    .flatMap((d) =>
      keys.map((k) => {
        const key = labelKey(d, k)
        return { key, name: REMINDER_NAMES[key][lang], time: clock(d.times[k], tz, lang), at: d.times[k] }
      }),
    )
    .sort((a, b) => a.at - b.at)
}

export interface PrayerInput {
  /** computeSchedule from *yesterday* (so the running Isha before Fajr is known) for ≥ 3 days */
  days: DayTimes[]
  tz: string | null
  lang: Lang
  city: string | null
  colors: { light: WidgetColors; dark: WidgetColors }
}

export function emptyPrayerProps(lang: Lang, colors: { light: WidgetColors; dark: WidgetColors }): PrayerWidgetProps {
  const t = prayerLabels(lang)
  return { v: 1, state: 'noLocation', lang, rtl: lang === 'ar', city: '', date: '', hijri: '', next: null, prev: null, soon: false, row: [], upcoming: [], t, colors, url: prayerUrl() }
}

/** the props a widget should show at instant `at` */
export function prayerPropsAt(input: PrayerInput, at: number): PrayerWidgetProps {
  const { days, tz, lang } = input
  const slots = slotsOf(days, tz, lang)
  const i = slots.findIndex((s) => s.at > at)
  const next = i >= 0 ? slots[i] : null
  const prev = i > 0 ? slots[i - 1] : i < 0 && slots.length ? slots[slots.length - 1] : null
  const today = days.find((d) => d.date === ymdKey(at, tz))
  const row = today
    ? slotsOf([today], tz, lang, FARD_KEYS).map((s) => ({ ...s, past: s.at <= at, isNext: !!next && s.at === next.at }))
    : []
  return {
    v: 1,
    state: next ? 'ok' : 'stale',
    lang,
    rtl: lang === 'ar',
    city: input.city ?? '',
    date: dayLabel(at, tz, lang),
    hijri: hijriLabel(at, tz, lang),
    next,
    prev,
    soon: !!next && next.at - at <= SOON_MIN * MIN,
    row,
    upcoming: slots.filter((s) => s.at > at).slice(0, 18),
    t: prayerLabels(lang),
    colors: input.colors,
    url: prayerUrl(),
  }
}

export interface TimelineEntry<P> {
  date: number
  props: P
}

/**
 * WidgetKit timeline: one entry now, then one at every moment the picture changes — 30 min before each
 * time (gold "starting soon"), at each time (next one takes over), and at local midnight (date + Hijri).
 * Ends with a "stale — open the app" entry after the last computed time, so a widget left alone for days
 * never shows a wrong "next prayer".
 */
export function buildPrayerTimeline(input: PrayerInput, now: number): TimelineEntry<PrayerWidgetProps>[] {
  const slots = slotsOf(input.days, input.tz, input.lang)
  const last = slots.length ? slots[slots.length - 1].at : now
  const points = new Set<number>([now])
  for (const s of slots) {
    if (s.at > now) points.add(s.at)
    const soon = s.at - SOON_MIN * MIN
    if (soon > now) points.add(soon)
  }
  for (let m = nextMidnight(now, input.tz); m < last; m = nextMidnight(m, input.tz)) points.add(m)
  return [...points]
    .filter((p) => p <= last)
    .sort((a, b) => a - b)
    .map((date) => ({ date, props: prayerPropsAt(input, date) }))
}

// ───────────────────────────── ayah of the day ─────────────────────────────

/** Same choice as the Home screen's "Ayah of the day": one curated ayah per device-local calendar day. */
export function ayahKeyFor(now: number) {
  const day = Math.floor((now - new Date(now).getTimezoneOffset() * MIN) / 864e5)
  return curatedAyahKeys[((day % curatedAyahKeys.length) + curatedAyahKeys.length) % curatedAyahKeys.length]
}

/** next device-local midnight */
export function nextLocalMidnight(now: number) {
  const d = new Date(now)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()
}

export interface AyahWidgetProps {
  v: 1
  state: 'ok' | 'loading'
  lang: Lang
  rtl: boolean
  title: string
  /** "Ayat al-Kursi" etc. when the ayah has a well-known name */
  famous: string
  ar: string
  translation: string
  /** "Al-Baqarah · 2:255" */
  ref: string
  surahAr: string
  colors: { light: WidgetColors; dark: WidgetColors }
  url: string
}

export interface VerseText {
  ar: string
  en: string
  bn: string | null
}

export function ayahProps(key: string, verse: VerseText | null, lang: Lang, colors: { light: WidgetColors; dark: WidgetColors }): AyahWidgetProps {
  const [s, a] = key.split(':').map(Number)
  const ch = getChapterLite(s)
  const famous = getFamousAyah(key)
  const name = lang === 'bn' ? (ch.nameBn ?? ch.nameSimple) : lang === 'ar' ? ch.nameArabic : ch.nameSimple
  const title = { en: 'Ayah of the day', bn: 'আজকের আয়াত', ar: 'آية اليوم' }[lang]
  return {
    v: 1,
    state: verse ? 'ok' : 'loading',
    lang,
    rtl: lang === 'ar',
    title,
    famous: famous ? ((famous as unknown as Record<Lang, string | undefined>)[lang] ?? famous.en) : '',
    ar: verse?.ar ?? '',
    translation: verse ? ((lang === 'bn' ? verse.bn : null) ?? verse.en) : '',
    ref: `${name} · ${digits(`${s}:${a}`, lang)}`,
    surahAr: ch.nameArabic,
    colors,
    url: ayahUrl(s, a),
  }
}

/** Android: no timelines, so the widget gets several days at once and picks by `from` at render time */
export interface AyahWidgetDayProps {
  v: 1
  days: (AyahWidgetProps & { from: number })[]
}

/** today + the next `days` midnights, each with its ayah key — the timeline the Ayah widget runs on */
export function ayahSchedule(now: number, days = 3): { date: number; key: string }[] {
  const out = [{ date: now, key: ayahKeyFor(now) }]
  let t = now
  for (let i = 0; i < days; i++) {
    t = nextLocalMidnight(t)
    out.push({ date: t, key: ayahKeyFor(t) })
  }
  return out
}

// ───────────────────────────── Live Activity / ongoing countdown ─────────────────────────────

export const AUTO_START_MIN = 30
/** how long the "It's time for Asr" state stays after the prayer time before the countdown ends */
export const LINGER_MIN = 10

export interface CountdownProps {
  v: 1
  key: ReminderKey
  name: string
  /** Arabic name, shown small next to the localised one */
  nameAr: string
  time: string
  /** prayer time (ms) — the countdown target */
  at: number
  /** when the countdown started (ms) — progress origin */
  from: number
  city: string
  lang: Lang
  rtl: boolean
  t: { until: string; now: string; next: string }
  gold: string
  green: string
  url: string
}

export function countdownProps(next: Slot, from: number, tz: string | null, lang: Lang, city: string | null): CountdownProps {
  const t = prayerLabels(lang)
  return {
    v: 1,
    key: next.key,
    name: next.name,
    nameAr: REMINDER_NAMES[next.key].ar,
    time: next.time,
    at: next.at,
    from: Math.min(from, next.at - MIN),
    city: city ?? '',
    lang,
    rtl: lang === 'ar',
    t: { until: t.until, now: t.now, next: t.next },
    gold: '#f6dc90',
    green: palettes.light.hero[0],
    url: prayerUrl(),
  }
}

/** the next real prayer (never sunrise) after `now` */
export function nextFard(days: DayTimes[], tz: string | null, lang: Lang, now: number): Slot | null {
  return slotsOf(days, tz, lang, FARD_KEYS).find((s) => s.at > now) ?? null
}

/** whether an automatic countdown should be running right now for `next` */
export function inAutoWindow(next: Slot | null, now: number, minutes = AUTO_START_MIN) {
  return !!next && next.at > now && next.at - now <= minutes * MIN
}

/** auto-start decision: inside the window, not already covering this prayer, and not dismissed by the user */
export function shouldAutoStart(next: Slot | null, now: number, activeAt: number | null | undefined, dismissedAt: number | null | undefined, minutes = AUTO_START_MIN) {
  if (!next || !inAutoWindow(next, now, minutes)) return false
  if (activeAt === next.at) return false
  return dismissedAt !== next.at
}

/** Android alarms to schedule: skips the prayer whose countdown the user dismissed */
export const withoutDismissed = <T extends { at: number }>(items: T[], dismissedAt: number | null | undefined) => items.filter((a) => a.at !== dismissedAt)

/** when a countdown for `at` should be taken down */
export const countdownEndsAt = (at: number) => at + LINGER_MIN * MIN

/** Android: the ongoing-countdown alarms for the next few prayers (each fires AUTO_START_MIN before) */
export function countdownAlarms(days: DayTimes[], tz: string | null, lang: Lang, now: number, limit = 10) {
  return slotsOf(days, tz, lang, FARD_KEYS)
    .filter((s) => s.at - AUTO_START_MIN * MIN > now)
    .slice(0, limit)
    .map((s) => ({ id: `${s.key}-${s.at}`, fireAt: s.at - AUTO_START_MIN * MIN, at: s.at, title: s.name, body: s.time }))
}

// ───────────────────────────── Siri catalog ─────────────────────────────

/** Upcoming prayers published to the App Intents entity store; the Swift "Next prayer" intent answers from these. */
export function siriPrayerCatalog(days: DayTimes[], tz: string | null, lang: Lang, now: number, city: string | null) {
  return slotsOf(days, tz, lang, FARD_KEYS)
    .filter((s) => s.at > now - 6 * 3600_000)
    .slice(0, 16)
    .map((s) => ({ id: `${s.key}-${s.at}`, title: s.name, subtitle: s.time, metadata: { at: String(s.at), time: s.time, city: city ?? '', lang } }))
}
