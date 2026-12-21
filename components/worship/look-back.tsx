'use client'
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { selectExcused, useExcused, useWorship } from '@/lib/stores/worship'
import type { useInsights } from '@/lib/worship/hooks'
import { monthView } from '@/lib/worship/insights'
import { PRAYER_NAME, W } from '@/lib/worship/text'
import { Heading } from './bits'
import { DayArch, Leaf } from './window'
import type { Words } from './use-w'

export function LookBack({ openDate, date, insights, w, onSelect }: { openDate: string; date: string; insights: ReturnType<typeof useInsights>; w: Words; onSelect: (d: string) => void }) {
  const days = useWorship((s) => s.days)
  const excused = useExcused(selectExcused)
  const [y0, m0] = openDate.split('-').map(Number)
  const [back, setBack] = useState(0)
  const at = new Date(Date.UTC(y0, m0 - 1 - back, 1))
  const y = at.getUTCFullYear()
  const m = at.getUTCMonth() + 1
  const view = useMemo(() => monthView({ days }, excused, y, m, openDate), [days, excused, y, m, openDate])
  const nav = 'grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30'
  const any = insights.rows.some((r) => r.of > 0)
  const facts = [
    insights.streak.streak > 1 ? [insights.streak.streak, W.inRow] : null,
    view.full ? [view.full, W.fullDays] : null,
    view.fasts ? [view.fasts, W.fastsKept] : null,
  ].filter(Boolean) as [number, typeof W.inRow][]

  return (
    <section>
      <Heading>{w.t(W.lookBack)}</Heading>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <button type="button" className={nav} onClick={() => setBack(back + 1)} aria-label={w.t(W.prevMonth)}><ChevronLeft className="size-4 rtl:rotate-180" /></button>
            <h3 className="font-medium" aria-live="polite">{w.date(`${y}-${String(m).padStart(2, '0')}-01`, { month: 'long', year: 'numeric' })}</h3>
            <button type="button" className={nav} disabled={back === 0} onClick={() => setBack(back - 1)} aria-label={w.t(W.nextMonth)}><ChevronRight className="size-4 rtl:rotate-180" /></button>
          </div>
          <div className="grid grid-cols-7 justify-items-center gap-y-1.5">
            {/* 1 March 2026 was a Sunday */}
            {Array.from({ length: 7 }, (_, i) => <span key={i} className="pb-1 text-[11px] text-muted-foreground">{w.date(`2026-03-0${i + 1}`, { weekday: w.lang === 'en' ? 'narrow' : 'short' })}</span>)}
            {view.days.map((x, i) => (
              <button
                key={x.date} type="button" disabled={x.future} style={i === 0 ? { gridColumnStart: view.lead + 1 } : undefined}
                aria-pressed={x.date === date} onClick={() => onSelect(x.date)}
                aria-label={`${w.date(x.date, { day: 'numeric', month: 'long' })}. ${w.t(x.excused ? W.excused : W.prayedOf(x.prayed, w.n))}${x.fasted ? `. ${w.t(W.keyFast)}` : ''}`}
                className="flex w-full flex-col items-center gap-1 rounded-xl py-1.5 transition-colors enabled:hover:bg-muted"
              >
                <DayArch prayed={x.prayed} excused={x.excused} fasted={x.fasted} future={x.future} selected={x.date === date} className="h-9 w-auto" />
                <span className="text-[11px] leading-none tabular-nums text-muted-foreground">{w.n(i + 1)}</span>
              </button>
            ))}
          </div>
          <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5"><DayArch prayed={0} className="h-4 w-auto" />{w.t(W.keyNone)}</li>
            <li className="flex items-center gap-1.5"><DayArch prayed={5} className="h-4 w-auto" />{w.t(W.keyAll)}</li>
            <li className="flex items-center gap-1.5"><DayArch prayed={0} fasted className="h-4 w-auto" />{w.t(W.keyFast)}</li>
            <li className="flex items-center gap-1.5"><Leaf className="size-3.5" />{w.t(W.excused)}</li>
          </ul>
        </div>

        <div className="lg:pt-1">
          {facts.length ? (
            <ul className="mb-8 flex flex-wrap gap-x-8 gap-y-3">
              {facts.map(([v, label]) => <li key={label.en} className="flex items-baseline gap-2"><span className="font-display text-4xl leading-none tabular-nums">{w.n(v)}</span><span className="text-sm text-muted-foreground">{w.t(label)}</span></li>)}
            </ul>
          ) : null}
          {any ? (
            <>
              <h3 className="mb-4 text-sm font-medium text-muted-foreground">{w.n(w.t(W.each))}</h3>
              <ul className="space-y-4">
                {insights.rows.map((r) => (
                  <li key={r.prayer}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium">{w.t(PRAYER_NAME[r.prayer])}</span>
                      <span className="tabular-nums text-muted-foreground">{r.jamaah ? `${w.t(W.inJamaah(r.jamaah, w.n))} · ` : ''}{w.t(W.ofDays(r.prayed, r.of, w.n))}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full origin-left rounded-full bg-[var(--arch-lit)] transition-transform duration-700 ease-out rtl:origin-right" style={{ transform: `scaleX(${r.of ? r.prayed / r.of : 0})` }} />
                    </div>
                  </li>
                ))}
              </ul>
              {insights.streak.forgiven ? <p className="mt-5 text-sm text-muted-foreground">{w.t(W.graceUsed)}</p> : null}
            </>
          ) : <p className="text-sm text-muted-foreground">{w.t(W.hint)}</p>}
        </div>
      </div>
    </section>
  )
}
