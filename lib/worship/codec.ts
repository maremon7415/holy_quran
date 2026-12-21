/**
 * How one day of the worship log is stored: a short string of tokens, one per thing that was marked.
 *
 *   "fo1uo0 dj2abc zy3x"  =  fajr on time, dhuhr in congregation, fasted
 *
 * token = field (one letter, or `~` + a 4-character id for a deed the user made) + value (one character) + when it was
 * marked (base 36 seconds, counted from the start of that day in the earliest time zone). A full day is about 100 bytes,
 * so ten years of complete use stays near 360 KB (measured in tests/unit/worship.test.ts), well inside the sync cap.
 *
 * Every field carries its own time, which is what lets two offline devices mark different prayers of the same day and
 * keep both. Clearing a mark writes `-` with a time instead of dropping the token, so the clear also wins a merge.
 */

/** obligatory prayers */
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type Prayer = (typeof PRAYERS)[number]

export const FIELD = {
  fajr: 'f', dhuhr: 'd', asr: 'a', maghrib: 'm', isha: 'i',
  witr: 'w', tahajjud: 't', duha: 'u', sunnah: 's',
  fast: 'z',
} as const

/** o on time · j in congregation · l late · m missed · q missed, to be made up */
export type PrayerValue = 'o' | 'j' | 'l' | 'm' | 'q'
/** y fasted · u a make-up fast · m missed · q missed, to be made up */
export type FastValue = 'y' | 'u' | 'm' | 'q'
/** the user cleared the mark */
export const CLEAR = '-'

export interface Mark {
  v: string
  /** when it was marked, epoch seconds */
  at: number
}
/** field → mark (cleared marks included, as `-`) */
export type DayMarks = Record<string, Mark>

const TOKEN = /^(~[a-z0-9]{4}|[a-z])([a-z0-9-])([0-9a-z]{1,8})$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
export const isDateKey = (s: string) => DATE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`))
export const isField = (f: string) => /^(~[a-z0-9]{4}|[a-z])$/.test(f)

/** 00:00 of the date in UTC+14, the earliest a calendar day begins anywhere */
const origin = (date: string) => Date.parse(`${date}T00:00:00Z`) / 1000 - 50_400

export function decodeDay(date: string, s: string): DayMarks {
  const out: DayMarks = {}
  const o = origin(date)
  for (const tok of s.split(' ')) {
    const m = TOKEN.exec(tok)
    if (!m) continue
    const mark = { v: m[2], at: o + parseInt(m[3], 36) }
    out[m[1]] = out[m[1]] ? newerMark(out[m[1]], mark) : mark
  }
  return out
}

/** canonical: fields in a fixed order, so equal days are equal strings on every device */
export function encodeDay(date: string, marks: DayMarks): string {
  const o = origin(date)
  return Object.keys(marks)
    .sort()
    .map((f) => `${f}${marks[f].v}${Math.max(0, Math.round(marks[f].at - o)).toString(36)}`)
    .join(' ')
}

/** later mark wins; a tie falls to the larger value so both devices pick the same one (a real mark beats a clear) */
export const newerMark = (a: Mark, b: Mark): Mark => (a.at !== b.at ? (a.at > b.at ? a : b) : a.v >= b.v ? a : b)

export function mergeDayMarks(a: DayMarks, b: DayMarks): DayMarks {
  const out: DayMarks = { ...a }
  for (const [f, m] of Object.entries(b)) out[f] = out[f] ? newerMark(out[f], m) : m
  return out
}
