'use client'
import { useWorship } from '@/lib/stores/worship'
import type { FastValue } from '@/lib/worship/codec'
import type { FastKind } from '@/lib/worship/fasts'
import type { useWorshipDay } from '@/lib/worship/hooks'
import { awayText, FAST_HADITH, FAST_NAME, W } from '@/lib/worship/text'
import { HadithLine, Heading, pill } from './bits'
import { Crescent } from './window'
import type { Words } from './use-w'

export function Fasting({ d, w }: { d: ReturnType<typeof useWorshipDay>; w: Words }) {
  const mark = useWorship((s) => s.markFast)
  const f = d.fast
  const ramadan = f.kinds.includes('ramadan')
  const value = f.value as FastValue | undefined
  const choices: [FastValue, string][] = [['y', w.t(d.isOpen ? W.fastedToday : W.fasted)], ['u', w.t(W.fastMakeUp)]]
  if (ramadan) choices.splice(1, 1, ['m', w.t(W.fastMissed)], ['q', w.t(W.fastToQada)])
  const hadith = FAST_HADITH[(f.kinds.find((k) => k !== 'ramadan') ?? f.coming[0]?.kind) as FastKind]
  return (
    <section>
      <Heading>{w.t(W.fasting)}</Heading>
      {f.closed ? (
        <p className="text-sm">{w.t(f.closed === 'eid' ? W.noFastEid : W.noFastTashreeq)}</p>
      ) : d.excused ? (
        ramadan ? <p className="text-sm text-muted-foreground">{w.t(W.fastExcused)}</p> : null
      ) : (
        <>
          {f.kinds.length ? <p className="mb-3 flex items-center gap-2 text-sm font-medium"><Crescent className="size-4 text-gold" />{f.kinds.map((k) => w.t(FAST_NAME[k])).join(' · ')}</p> : null}
          <div className="flex flex-wrap gap-2">
            {choices.map(([v, label]) => <button key={v} type="button" aria-pressed={value === v} className={pill(value === v)} onClick={() => mark(d.date, value === v ? null : v)}>{label}</button>)}
          </div>
        </>
      )}
      {f.shawwal !== null ? <p className="mt-3 text-sm text-muted-foreground">{w.t(FAST_NAME.shawwal)}: {w.t(W.shawwalOf(f.shawwal, w.n))}</p> : null}
      {f.coming.length ? (
        <>
          <h3 className="mb-1 mt-6 text-sm font-medium text-muted-foreground">{w.t(W.comingUp)}</h3>
          <ul className="divide-y divide-border">
            {f.coming.map((x) => (
              <li key={x.kind} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{w.t(FAST_NAME[x.kind])}</span>
                  <span className="ms-2 text-muted-foreground">{w.date(x.from, { day: 'numeric', month: 'short' })}{x.to !== x.from && x.kind !== 'monthu' ? ` – ${w.date(x.to, { day: 'numeric', month: 'short' })}` : ''}</span>
                </span>
                <span className="shrink-0 text-muted-foreground">{w.t(awayText(x.daysAway, w.n))}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {hadith ? <HadithLine h={hadith} w={w} className="mt-3" /> : null}
    </section>
  )
}
