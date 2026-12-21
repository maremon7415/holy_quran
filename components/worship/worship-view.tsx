'use client'
import { useEffect, useState } from 'react'
import { useMounted } from '@/lib/lang'
import { trackAdhkar, useExcused, useWorship } from '@/lib/stores/worship'
import { hijriOn } from '@/lib/worship/fasts'
import { useInsights, useOwed, useWorshipClock, useWorshipDay } from '@/lib/worship/hooks'
import { HIJRI_MONTHS } from '@/lib/places/hijri'
import { kindText, W } from '@/lib/worship/text'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { T } from '@/lib/i18n/text'
import { KeepHereSwitch, Heading, pill, quietBtn } from './bits'
import { DayPanel, WeekStrip } from './day-panel'
import { Deeds } from './deeds'
import { Fasting } from './fasting'
import { LookBack } from './look-back'
import { Qada } from './qada'
import { adhkarSource, useAdhkarDone, useW } from './use-w'

/** the light in a lit window, tuned per theme so it reads on both paper and night */
const VARS = '[--arch-line:color-mix(in_oklab,var(--foreground)_17%,var(--card))] [--arch-ink:#4a2f08] [--arch-lit:#dfa63f] dark:[--arch-lit:#e2b45c]'

export function WorshipView() {
  const mounted = useMounted()
  return (
    <div className={`mx-auto max-w-5xl px-4 pb-32 pt-6 sm:px-6 sm:pt-10 lg:pb-20 ${VARS}`}>
      {mounted ? <Loaded /> : (
        <div aria-busy>
          <h1 className="font-display text-3xl sm:text-5xl"><T {...W.title} /></h1>
          <div className="mt-28 h-[340px] animate-pulse rounded-[2rem] bg-surface-2 sm:h-[420px]" />
        </div>
      )}
    </div>
  )
}

function Loaded() {
  const w = useW()
  useEffect(() => trackAdhkar(adhkarSource), [])
  const now = useWorshipClock()
  const [picked, setPicked] = useState<string | null>(null)
  const d = useWorshipDay(now, picked, useAdhkarDone())
  const insights = useInsights(d.open, now)
  const { witr } = useOwed()
  // the rest of the site shows the calculated date without a sighting offset; with one, two different dates would appear
  const h = hijriOn(d.date, d.shift)
  const hijri = d.shift ? '' : ` · ${w.n(h.d)} ${HIJRI_MONTHS[w.lang][h.m - 1]} ${w.n(h.y)}`
  return (
    <>
      <header className="mb-6 flex flex-col gap-5 sm:mb-8 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-tight sm:text-5xl">{w.t(W.title)}</h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            {w.date(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}{hijri}
          </p>
          <p className="mt-1 text-pretty text-sm sm:text-base">{w.t(kindText(insights.kind, w.n))}</p>
        </div>
        <WeekStrip d={d} w={w} onSelect={setPicked} />
      </header>
      {d.isOpen ? null : (
        <div className="-mt-2 mb-3 flex justify-center"><button type="button" className={pill(false)} onClick={() => setPicked(null)}>{w.t(W.backToday)}</button></div>
      )}
      <DayPanel d={d} w={w} witr={witr} />

      <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-12"><Deeds d={d} w={w} /><Fasting d={d} w={w} /></div>
        <Qada w={w} />
      </div>
      <div className="mt-14">
        <LookBack
          openDate={d.open.date} date={d.date} insights={insights} w={w}
          onSelect={(x) => {
            setPicked(x === d.open.date ? null : x)
            window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
          }}
        />
      </div>
      <Private d={d} w={w} />
    </>
  )
}

function Private({ d, w }: { d: ReturnType<typeof useWorshipDay>; w: ReturnType<typeof useW> }) {
  const setPref = useWorship((s) => s.setPref)
  const reset = useWorship((s) => s.reset)
  const resetExcused = useExcused((s) => s.reset)
  const [ask, setAsk] = useState(false)
  return (
    <section className="mt-14">
      <Heading>{w.t(W.privacy)}</Heading>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-5">
          <p className="text-sm leading-relaxed text-muted-foreground">{w.t(W.privacyBody)}</p>
          <button type="button" className="h-10 text-sm text-destructive underline-offset-4 hover:underline" onClick={() => setAsk(true)}>{w.t(W.clearAll)}</button>
        </div>
        <div className="space-y-6">
          <div><p className="mb-3 text-sm font-medium">{w.t(W.excused)}</p><KeepHereSwitch w={w} /></div>
          <div role="group" aria-label={w.t(W.moon)}>
            <p className="mb-3 text-sm font-medium">{w.t(W.moon)}</p>
            <div className="flex flex-wrap gap-2">
              {([0, 1] as const).map((x) => <button key={x} type="button" aria-pressed={d.shift === x} className={pill(d.shift === x)} onClick={() => setPref('moon', x)}>{w.t(x ? W.moon1 : W.moon0)}</button>)}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{w.t(W.moonNote)}</p>
          </div>
        </div>
      </div>
      <Dialog open={ask} onOpenChange={setAsk}>
        <DialogContent className="rounded-3xl" showCloseButton={false}>
          <DialogTitle className="font-display text-xl">{w.t(W.clearAsk)}</DialogTitle>
          <p className="text-sm text-muted-foreground">{w.t(W.clearBody)}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={quietBtn} onClick={() => setAsk(false)}>{w.t(W.cancel)}</button>
            <button type="button" className="h-11 rounded-full bg-destructive px-5 text-sm font-semibold text-destructive-foreground" onClick={() => { reset(); resetExcused(); setAsk(false) }}>{w.t(W.clearAll)}</button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
