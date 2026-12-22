'use client'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Check, RotateCcw, Undo2 } from 'lucide-react'
import { ADHKAR_SET_INFO, adhkarFor, isAdhkarSet, type AdhkarSet, type Dhikr } from '@/data/content/adhkar'
import { useAdhkar } from '@/lib/stores/adhkar'
import { useLang, useMounted, useTx } from '@/lib/lang'
import { UiIcon } from '@/components/ui-icon'
import { trackAdhkar } from '@/lib/stores/worship'
import { adhkarSource } from '@/components/worship/use-w'
import { cn } from '@/lib/utils'
import { countOf, dayKey, defaultSet, effectiveDay, emptyDay, progressKey, setSummary } from './progress'

const SETS: AdhkarSet[] = ['morning', 'evening', 'after-salah']
const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function AdhkarView() {
  const mounted = useMounted()
  const t = useTx()
  const lang = useLang()
  const stored = useAdhkar()
  const [choice, setChoice] = useState<AdhkarSet | null>(null)
  const [clockDay, setClockDay] = useState(() => dayKey(Date.now()))

  // ?set=morning|evening|after-salah picks the set; otherwise by time of day
  useIsoLayout(() => {
    const q = new URLSearchParams(window.location.search).get('set')
    setChoice(isAdhkarSet(q) ? q : defaultSet(new Date().getHours()))
    delete document.documentElement.dataset.adhkarWait // set before paint by adhkarWaitScript
  }, [])
  useEffect(() => {
    const id = setInterval(() => setClockDay(dayKey(Date.now())), 60_000)
    return () => clearInterval(id)
  }, [])

  // a finished set is remembered in "My worship" for those who use it
  useEffect(() => trackAdhkar(adhkarSource), [])

  const set = choice ?? 'morning'
  // Server HTML carries the full adhkar text (SEO); persisted counts only appear after hydration.
  const state = mounted ? stored : emptyDay(clockDay)
  const today = effectiveDay(state.day, clockDay)
  const items = useMemo(() => adhkarFor(set), [set])
  const summary = setSummary(state, today, set)
  const nf = lang === 'bn' ? (n: number) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]) : (n: number) => String(n)
  const info = ADHKAR_SET_INFO[set]

  const pick = (s: AdhkarSet) => {
    setChoice(s)
    try { window.history.replaceState(null, '', `?set=${s}`) } catch { /* ignore */ }
  }

  const ready = mounted && choice !== null
  const pct = summary.asked ? Math.round((summary.said / summary.asked) * 100) : 0

  return (
    <div aria-busy={!ready} className="mx-auto max-w-3xl px-4 pb-32 pt-6 sm:px-6 lg:pb-16 lg:pt-10">
      <div className="mb-5 flex items-center gap-4">
        <UiIcon name="tasbih" size={56} />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{t({ en: 'Hisn al-Muslim', bn: 'হিসনুল মুসলিম', ar: 'حصن المسلم' })}</p>
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">{t({ en: 'Morning & evening adhkar', bn: 'সকাল-সন্ধ্যার যিকির', ar: 'أذكار الصباح والمساء' })}</h1>
        </div>
      </div>

      <div role="group" aria-label={t({ en: 'Choose a set', bn: 'সেট বেছে নিন', ar: 'اختر المجموعة' })} className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {SETS.map((s) => (
          <button key={s} type="button" aria-pressed={s === set} onClick={() => pick(s)} className={cn('h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100', s === set ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}>
            {t(ADHKAR_SET_INFO[s].title)}
          </button>
        ))}
      </div>

      <section className="card-soft mb-5 p-5 [html[data-adhkar-wait]_&]:opacity-0" aria-labelledby="adhkar-progress">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="adhkar-progress" className="font-display text-lg font-semibold">{summary.complete ? t({ en: 'Completed for today', bn: 'আজকের জন্য সম্পন্ন', ar: 'اكتمل ورد اليوم' }) : t(info.title)}</h2>
            <p className="text-sm text-muted-foreground">{t(info.when)}</p>
          </div>
          <button type="button" onClick={() => stored.reset(set)} className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-sm font-medium transition hover:border-primary/40 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100">
            <RotateCcw className="size-4" aria-hidden /> {t({ en: 'Reset set', bn: 'সেট রিসেট', ar: 'إعادة ضبط المجموعة' })}
          </button>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t({ en: 'Progress', bn: 'অগ্রগতি', ar: 'التقدم' })}>
          <div className={cn('h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none', summary.complete ? 'bg-primary' : 'bg-gold')} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-sm tabular-nums text-muted-foreground" role="status" aria-live="polite">
          {t({ en: `${summary.done} of ${summary.total} done`, bn: `${nf(summary.done)}/${nf(summary.total)} সম্পন্ন`, ar: `${summary.done} من ${summary.total}` })}
        </p>
      </section>

      <ol className="space-y-4 [html[data-adhkar-wait]_&]:opacity-0">
        {items.map((d, i) => (
          <li key={d.id}>
            <DhikrCard d={d} set={set} index={i} count={countOf(state, today, progressKey(set, d.id))} nf={nf} />
          </li>
        ))}
      </ol>
    </div>
  )
}

function DhikrCard({ d, set, index, count, nf }: { d: Dhikr; set: AdhkarSet; index: number; count: number; nf: (n: number) => string }) {
  const t = useTx()
  const lang = useLang()
  const tap = useAdhkar((s) => s.tap)
  const undo = useAdhkar((s) => s.undo)
  const done = count >= d.count
  const translation = lang === 'bn' ? d.bn : d.en
  const label = t({ en: `Count dhikr ${index + 1}: ${count} of ${d.count}`, bn: `যিকির ${nf(index + 1)} গণনা করুন: ${nf(count)}/${nf(d.count)}`, ar: `عُدّ الذكر ${index + 1}: ${count} من ${d.count}` })
  return (
    <article className={cn('card-soft p-5 sm:p-6', done && 'border-primary/50')}>
      <p lang="ar" dir="rtl" className="font-arabic text-2xl leading-[2] text-gold sm:text-3xl whitespace-pre-line">{d.ar}</p>
      {d.tl && <p className="mt-2 font-display italic">{d.tl}</p>}
      <p className="mt-2 text-sm text-muted-foreground">{translation}</p>
      <p className="mt-2 text-xs text-muted-foreground/80">{d.ref}</p>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => tap(set, d.id, d.count)}
          disabled={done}
          aria-label={label}
          className={cn('inline-flex h-12 min-w-28 flex-1 items-center justify-center gap-2 rounded-full border-2 px-5 font-semibold tabular-nums outline-none transition focus-visible:ring-4 focus-visible:ring-primary/30 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 sm:flex-none sm:min-w-40', done ? 'border-primary bg-primary text-primary-foreground' : 'border-gold/50 bg-card hover:border-gold')}
          style={{ touchAction: 'manipulation' }}
        >
          {done ? <><Check className="size-4" aria-hidden /> {t({ en: 'Done', bn: 'সম্পন্ন', ar: 'تم' })}</> : <span>{nf(count)} / {nf(d.count)}</span>}
        </button>
        <button type="button" onClick={() => undo(set, d.id)} disabled={count <= 0} aria-label={t({ en: 'Undo one', bn: 'একটি ফিরান', ar: 'تراجع' })} className="inline-flex size-12 items-center justify-center rounded-full border bg-card transition hover:border-primary/40 active:scale-95 disabled:opacity-40 motion-reduce:transition-none motion-reduce:active:scale-100">
          <Undo2 className="size-4" aria-hidden />
        </button>
        <span className="sr-only" role="status" aria-live="polite">{`${count} / ${d.count}`}</span>
      </div>
    </article>
  )
}
