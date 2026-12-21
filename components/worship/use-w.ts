'use client'
import { useMemo } from 'react'
import { useLang } from '@/lib/lang'
import { num, pick, type Tr } from '@/lib/i18n/t'
import { bnPeriod } from '@/lib/places/dates'
import { useAdhkar } from '@/lib/stores/adhkar'
import { dayKey, setSummary } from '@/components/adhkar/progress'
import type { AutoDone } from '@/lib/worship/deeds'

const LOCALE = { en: 'en-GB', bn: 'bn-BD', ar: 'ar-u-nu-latn' }

/** words, digits, clock times and dates in the interface language */
export function useW() {
  const lang = useLang()
  return useMemo(() => {
    const n = (x: number | string) => num(lang, x)
    return {
      lang,
      n,
      t: (v: Tr) => pick(lang, v),
      /** "5:12 PM" · "বিকাল ৫:১২" */
      clock: (ms: number, tz: string | null) => {
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz ?? undefined, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map((x) => [x.type, x.value]))
        const h = +p.hour
        const time = `${h % 12 || 12}:${p.minute}`
        return lang === 'bn' ? `${bnPeriod(h)} ${n(time)}` : lang === 'ar' ? `${time} ${h < 12 ? 'ص' : 'م'}` : `${time} ${h < 12 ? 'AM' : 'PM'}`
      },
      /** a yyyy-mm-dd date */
      date: (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang], { ...o, timeZone: 'UTC' }).format(Date.parse(`${d}T12:00:00Z`)),
    }
  }, [lang])
}
export type Words = ReturnType<typeof useW>

/** today's finished adhkar sets, straight from the adhkar page's own store */
export function useAdhkarDone(): Omit<AutoDone, 'quran'> {
  const day = useAdhkar((s) => s.day)
  const counts = useAdhkar((s) => s.counts)
  return useMemo(() => {
    const on = (set: 'morning' | 'evening') => new Set(setSummary({ day, counts }, day, set).complete ? [day] : [])
    return { morning: on('morning'), evening: on('evening') }
  }, [day, counts])
}
export const adhkarSource = {
  subscribe: (f: () => void) => useAdhkar.subscribe(f),
  finished: () => {
    const s = useAdhkar.getState()
    const day = s.day || dayKey(Date.now())
    return { day, morning: setSummary(s, day, 'morning').complete, evening: setSummary(s, day, 'evening').complete }
  },
}
