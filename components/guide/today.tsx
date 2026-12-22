'use client'
import Link from '@/components/app-link'
import { useEffect, useState } from 'react'
import { UiIcon } from '@/components/ui-icon'
import type { L } from '@/data/guide/types'
import { twin, guidePath, type GuideLocale } from '@/lib/guide/links'
import { todayGuides, type TodayPick } from '@/lib/guide/today'
import { useTx } from '@/lib/lang'
import { addDays } from '@/lib/places/dates'
import { fmtHijri, hijriOf } from '@/lib/places/hijri'
import { useMoonShift } from '@/lib/worship/hooks'

export interface TodayGuide { name: L; icon: string }

/** Three guides for this day. The server renders the everyday ones; the browser then uses the reader's own date and hour. */
export function TodayStrip({ guides, locale }: { guides: Record<string, TodayGuide>; locale: GuideLocale }) {
  const t = useTx()
  // countries that sight their own moon are usually a day behind Saudi Arabia
  const shift = useMoonShift()
  const [now, setNow] = useState<{ picks: TodayPick[]; date?: L }>(() => ({ picks: todayGuides({ weekday: 2, hour: 15, hijri: { m: 3, d: 20 } }) }))
  useEffect(() => {
    const d = new Date()
    const h = hijriOf(addDays({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }, -shift))
    const day = (loc: string) => d.toLocaleDateString(loc, { weekday: 'long' })
    setNow({
      picks: todayGuides({ weekday: d.getDay(), hour: d.getHours(), hijri: h }),
      date: { en: `${day('en-GB')}, ${fmtHijri(h, 'en')}`, bn: `${day('bn-BD')}, ${fmtHijri(h, 'bn')}`, ar: `${day('ar')}، ${fmtHijri(h, 'ar')}` },
    })
  }, [shift])
  return (
    <section aria-labelledby="today-h" data-guide-today className="grid content-start">
      <h2 id="today-h" className="font-display text-2xl font-semibold">{t({ en: 'Today', bn: 'আজ', ar: 'اليوم' })}</h2>
      <p className="mt-0.5 min-h-5 text-sm text-muted-foreground">{now.date ? t(now.date) : null}</p>
      <ul className="mt-3 divide-y divide-border border-y border-border">
        {now.picks.map((p) => (
          <li key={p.slug}>
            <Link href={twin(locale, guidePath(p.slug))} className="group flex min-h-16 items-center gap-4 py-3">
              <UiIcon name={guides[p.slug].icon} size={34} />
              <span className="min-w-0">
                <span className="block text-sm text-muted-foreground">{t(p.why)}</span>
                <span className="block text-[17px] font-semibold leading-snug group-hover:text-primary">{t(guides[p.slug].name)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
