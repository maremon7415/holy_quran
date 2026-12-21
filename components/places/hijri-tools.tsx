'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang, useMounted, useTx } from '@/lib/lang'
import { num } from '@/lib/i18n/t'
import { cmpYmd, fmtDate, ymdKey, type Ymd } from '@/lib/places/dates'
import { countryMoonShift, localGregorian, localHijri, type MoonShift } from '@/lib/places/moon'
import { MOON, moonBasis, moonSettingText } from '@/lib/places/moon-text'
import { dayParts } from '@/lib/prayer/times'
import { useMoonShift } from '@/lib/stores/moon'
import { usePrayerPrefs } from '@/lib/stores/prayer'
import { MoonSettingControl } from './moon-setting'
import { fmtHijri, gregorianOf, hijriOf, HIJRI_MONTHS, type Hijri } from '@/lib/places/hijri'

/** the reader's calendar day: that of the city they chose, else the device's */
const localToday = (): Ymd => dayParts(Date.now(), usePrayerPrefs.getState().tz)
const field = 'h-11 w-full rounded-2xl border bg-background px-3 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20'

/**
 * The Umm al-Qura date beside the one expected where the reader is. The server renders today in Asia/Dhaka and, on the
 * second card, Bangladesh; on mount both move to the visitor's own calendar day, and the second card to their own
 * offset when it is neither the Saudi nor the Bangladeshi one.
 */
export function HijriLive({ greg: g0 }: { greg: Ymd }) {
  const t = useTx()
  const mounted = useMounted()
  const own = useMoonShift()
  const [greg, setGreg] = useState<Ymd>(g0)
  useEffect(() => { setGreg(localToday()) }, [])
  const bd = countryMoonShift('BD')
  const other: MoonShift = mounted && own !== 0 ? own : bd
  const uq = hijriOf(greg)
  const lang = useLang()
  const loc = lang === 'bn' ? 'bn' : 'en'
  const yours = <span className="shrink-0 whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground" data-testid="hijri-yours">{t({ en: 'Your date', bn: 'আপনার তারিখ', ar: 'تاريخك' })}</span>
  return (
    <>
      <div className="mt-6 grid gap-3 md:grid-cols-2" data-testid="hijri-live">
        <div className="rounded-3xl border border-border bg-card/85 p-5 backdrop-blur">
          <div className="flex min-h-6 items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">{t({ en: 'Hijri date today (Umm al-Qura)', bn: 'আজকের হিজরি তারিখ (উম্মুল কুরা)', ar: 'التاريخ الهجري اليوم (أم القرى)' })}</p>
            {mounted && own === 0 ? yours : null}
          </div>
          <p lang="ar" dir="rtl" className="font-arabic text-gradient-gold mt-2 text-3xl leading-[1.8] sm:text-4xl">{fmtHijri(uq, 'ar')}</p>
          <p className="font-display text-2xl font-semibold" data-testid="hijri-en"><bdi>{fmtHijri(uq, 'en')}</bdi></p>
          <p lang="bn" className="font-bangla mt-1 text-lg">{fmtHijri(uq, 'bn')}</p>
          <p className="mt-3 text-sm text-muted-foreground">{fmtDate(greg, loc, { weekday: true })}</p>
        </div>
        <div className="rounded-3xl border border-border bg-card/85 p-5 backdrop-blur">
          <div className="flex min-h-6 items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold">{other === bd
              ? t({ en: 'Local sighting, e.g. Bangladesh, India, Pakistan (estimate)', bn: 'স্থানীয় চাঁদ দেখা, যেমন বাংলাদেশ, ভারত, পাকিস্তান (আনুমানিক)', ar: 'الرؤية المحلية، مثل بنغلاديش والهند وباكستان (تقديري)' })
              : t(moonSettingText(other))}</p>
            {mounted && own === other ? yours : null}
          </div>
          <p className="font-display mt-2 text-2xl font-semibold" data-testid="hijri-bd">{fmtHijri(localHijri(greg, other), lang)}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{other === bd
            ? t({ en: 'Countries that follow local moon sighting are often one day behind Saudi Arabia. This is an estimate (Umm al-Qura minus one day), not an official announcement.', bn: 'যেসব দেশে স্থানীয় চাঁদ দেখার ভিত্তিতে তারিখ নির্ধারিত হয়, সেখানে তা প্রায়ই সৌদি আরবের একদিন পরে থাকে। এটি আনুমানিক (উম্মুল কুরা থেকে এক দিন কম), সরকারি ঘোষণা নয়।', ar: 'الدول التي تعتمد على الرؤية المحلية تتأخر غالبًا يومًا عن السعودية. هذا تقدير وليس إعلانًا رسميًا.' })
            : t(moonBasis(other))}</p>
        </div>
      </div>
      <MoonSettingControl className="mt-5" />
    </>
  )
}

export interface UpcomingEvent { id: string; name: string; text: string; hijriMonth: number; hijriDay: number }

/** The next observances. Rendered on the server by Umm al-Qura (as its note says); the reader's own offset applies on mount. */
export function HijriUpcoming({ events, greg: g0, count = 8 }: { events: UpcomingEvent[]; greg: Ymd; count?: number }) {
  const t = useTx()
  const lang = useLang()
  const loc = lang === 'bn' ? 'bn' : 'en'
  const mounted = useMounted()
  const own = useMoonShift()
  const shift: MoonShift = mounted ? own : 0
  const [today, setToday] = useState<Ymd>(g0)
  useEffect(() => { setToday(localToday()) }, [])
  const list = useMemo(() => {
    const hy = localHijri(today, shift).y
    return events
      .map((e) => {
        const date = localGregorian(hy, e.hijriMonth, e.hijriDay, shift)
        return { e, date: date && cmpYmd(date, today) >= 0 ? date : localGregorian(hy + 1, e.hijriMonth, e.hijriDay, shift)! }
      })
      .sort((a, b) => cmpYmd(a.date, b.date))
      .slice(0, count)
  }, [events, today, shift, count])
  const n = (v: number) => num(lang, v)
  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">{t(moonBasis(shift))} {t({ en: 'The actual day depends on moon sighting.', bn: 'প্রকৃত দিন চাঁদ দেখার উপর নির্ভর করে।', ar: 'واليوم الفعلي يتبع رؤية الهلال.' })}</p>
      <ul className="grid gap-3 sm:grid-cols-2" data-testid="hijri-upcoming">
        {list.map(({ e, date }) => {
          const days = Math.round(cmpYmd(date, today) / 864e5)
          return (
            <li key={e.id} className="card-soft rounded-3xl p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold">{e.name}</h3>
                <span className="shrink-0 text-xs font-semibold text-primary">{days === 0 ? t(MOON.today) : days === 1 ? t({ en: 'Tomorrow', bn: 'আগামীকাল', ar: 'غدًا' }) : t({ en: `in ${days} days`, bn: `${n(days)} দিন পর`, ar: `بعد ${n(days)} يومًا` })}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{fmtDate(date, loc, { weekday: true })} · {n(e.hijriDay)} {HIJRI_MONTHS[lang][e.hijriMonth - 1]}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{e.text}</p>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** Gregorian ↔ Hijri (Umm al-Qura) converter. */
export function HijriConverter({ initial }: { initial: Ymd }) {
  const t = useTx()
  const lang = useLang()
  const loc = lang === 'bn' ? 'bn' : 'en'
  const [gDate, setGDate] = useState(ymdKey(initial))
  const gInput = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // a date picked before the page became interactive is kept
    const typed = gInput.current?.value
    setGDate(typed && typed !== ymdKey(initial) ? typed : ymdKey(localToday()))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const gRes = useMemo(() => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(gDate)
    if (!m) return null
    const y = +m[1]
    if (y < 1900 || y > 2076) return 'range' as const
    return hijriOf({ y, m: +m[2], d: +m[3] })
  }, [gDate])

  const [hy, setHy] = useState(1448)
  const [hm, setHm] = useState(1)
  const [hd, setHd] = useState(1)
  useEffect(() => { const h = hijriOf(localToday()); setHy(h.y); setHm(h.m); setHd(h.d) }, [])
  const hRes = useMemo(() => (hy >= 1318 && hy <= 1500 ? gregorianOf(hy, hm, hd) : 'range' as const), [hy, hm, hd])

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form className="card-soft rounded-3xl p-5" onSubmit={(e) => e.preventDefault()} aria-labelledby="g2h">
        <h3 id="g2h" className="font-semibold">{t({ en: 'Gregorian → Hijri', bn: 'ইংরেজি → হিজরি', ar: 'ميلادي ← هجري' })}</h3>
        <label className="mt-3 block text-sm">
          <span className="mb-1.5 block text-muted-foreground">{t({ en: 'Gregorian date', bn: 'ইংরেজি তারিখ', ar: 'التاريخ الميلادي' })}</span>
          <input ref={gInput} type="date" value={gDate} min="1900-01-01" max="2076-12-31" onChange={(e) => setGDate(e.target.value)} className={field} />
        </label>
        <div className="mt-4 min-h-14 rounded-2xl bg-muted/60 p-3 text-sm" aria-live="polite" data-testid="g2h-result">
          {gRes === 'range' ? t({ en: 'Supported range: 1900–2076.', bn: 'সমর্থিত সীমা: ১৯০০–২০৭৬।', ar: 'النطاق المدعوم: ١٩٠٠–٢٠٧٦.' }) : gRes ? (
            <>
              <p className="font-display text-lg font-semibold">{fmtHijri(gRes, lang)}</p>
              <p lang="ar" dir="rtl" className="font-arabic text-lg">{fmtHijri(gRes, 'ar')}</p>
            </>
          ) : '—'}
        </div>
      </form>
      <form className="card-soft rounded-3xl p-5" onSubmit={(e) => e.preventDefault()} aria-labelledby="h2g">
        <h3 id="h2g" className="font-semibold">{t({ en: 'Hijri → Gregorian', bn: 'হিজরি → ইংরেজি', ar: 'هجري ← ميلادي' })}</h3>
        <div className="mt-3 grid grid-cols-[1fr_2fr_1fr] gap-2">
          <label className="text-sm"><span className="mb-1.5 block text-muted-foreground">{t({ en: 'Year', bn: 'সাল', ar: 'السنة' })}</span>
            <input type="number" inputMode="numeric" value={hy} min={1318} max={1500} onChange={(e) => setHy(+e.target.value)} className={field} /></label>
          <label className="text-sm"><span className="mb-1.5 block text-muted-foreground">{t({ en: 'Month', bn: 'মাস', ar: 'الشهر' })}</span>
            <select value={hm} onChange={(e) => setHm(+e.target.value)} className={field}>{HIJRI_MONTHS[lang].map((n, i) => <option key={n} value={i + 1}>{i + 1}. {n}</option>)}</select></label>
          <label className="text-sm"><span className="mb-1.5 block text-muted-foreground">{t({ en: 'Day', bn: 'তারিখ', ar: 'اليوم' })}</span>
            <select value={hd} onChange={(e) => setHd(+e.target.value)} className={field}>{Array.from({ length: 30 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
        </div>
        <div className="mt-4 min-h-14 rounded-2xl bg-muted/60 p-3 text-sm" aria-live="polite" data-testid="h2g-result">
          {hRes === 'range' ? t({ en: 'Supported range: 1318–1500 AH.', bn: 'সমর্থিত সীমা: ১৩১৮–১৫০০ হিজরি।', ar: 'النطاق المدعوم: ١٣١٨–١٥٠٠ هـ.' }) : hRes ? (
            <p className="font-display text-lg font-semibold">{fmtDate(hRes, loc, { weekday: true })}</p>
          ) : t({ en: 'That month has only 29 days in this year.', bn: 'এই বছরে ওই মাসে ২৯ দিন।', ar: 'هذا الشهر ٢٩ يومًا في هذه السنة.' })}
        </div>
      </form>
    </div>
  )
}

export type { Hijri }
