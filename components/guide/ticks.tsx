'use client'
import { Check, RotateCcw } from 'lucide-react'
import type { L } from '@/data/guide/types'
import { num } from '@/lib/i18n/t'
import { useLang, useMounted, useTx } from '@/lib/lang'
import { progressOf } from '@/lib/guide/progress'
import { cn } from '@/lib/utils'
import { useGuideTicks } from './store'

const useTicked = (slug: string, id: string) => {
  const mounted = useMounted()
  return useGuideTicks((s) => !!s.ticks[slug]?.[id]) && mounted
}

/** The step number itself is the tick box. */
export function StepTick({ slug, id, n, title }: { slug: string; id: string; n: number; title: L }) {
  const t = useTx()
  const lang = useLang()
  const on = useTicked(slug, id)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={`${num(lang, n)}. ${t(title)}: ${t({ en: 'done', bn: 'সম্পন্ন', ar: 'تم' })}`}
      data-guide-tick={id}
      onClick={() => useGuideTicks.getState().toggle(slug, id)}
      className={cn(
        // the 44px touch target is larger than the visible circle
        'relative z-10 grid size-10 place-items-center rounded-full border-2 text-sm font-bold tabular-nums transition-[background-color,border-color,color,transform] duration-200 after:absolute after:-inset-1 active:scale-95',
        on ? 'border-primary bg-primary text-primary-foreground' : 'border-primary/45 bg-background text-primary hover:border-primary hover:bg-accent',
      )}
    >
      {on ? <Check className="size-5" strokeWidth={3} aria-hidden /> : <span aria-hidden>{num(lang, n)}</span>}
    </button>
  )
}

export function ChecklistItem({ slug, id, text }: { slug: string; id: string; text: L }) {
  const t = useTx()
  const on = useTicked(slug, id)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      data-guide-tick={id}
      onClick={() => useGuideTicks.getState().toggle(slug, id)}
      className="group flex min-h-11 w-full items-start gap-3 py-2.5 text-start"
    >
      <span aria-hidden className={cn('mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 transition-colors', on ? 'border-primary bg-primary text-primary-foreground' : 'border-primary/45 group-hover:border-primary')}>
        {on && <Check className="size-4" strokeWidth={3} />}
      </span>
      <span className={cn('text-[15px] leading-relaxed transition-colors', on && 'text-muted-foreground line-through decoration-primary/40')}>{t(text)}</span>
    </button>
  )
}

/** Where the reader is: bar, count, a link to the next step, and a reset. */
export function GuideProgress({ slug, items }: { slug: string; items: { id: string; label: L; href: string }[] }) {
  const t = useTx()
  const lang = useLang()
  const mounted = useMounted()
  const ticks = useGuideTicks((s) => s.ticks)
  const p = progressOf(mounted ? ticks : {}, slug, items.map((i) => i.id))
  const next = items.find((i) => i.id === p.next)
  const finished = p.done === p.total
  return (
    <section aria-label={t({ en: 'Your progress', bn: 'আপনার অগ্রগতি', ar: 'تقدّمك' })} data-guide-progress className="mt-7 border-y border-border py-4">
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 text-sm font-medium" aria-live="polite">
          {finished
            ? t({ en: 'All done. May Allah accept it.', bn: 'সব সম্পন্ন। আল্লাহ কবুল করুন।', ar: 'اكتمل كل شيء. تقبّل الله.' })
            : p.done === 0
              ? t({ en: 'Tap a number or a box to tick it off. It is saved on this device.', bn: 'নম্বর বা ঘরে চাপ দিয়ে টিক দিন। এই ডিভাইসেই সংরক্ষিত থাকে।', ar: 'اضغط على الرقم أو المربع لوضع علامة. يُحفظ على هذا الجهاز.' })
              : <>{t({ en: 'Next', bn: 'এরপর', ar: 'التالي' })}: <a href={next!.href} className="font-semibold text-primary underline underline-offset-4">{t(next!.label)}</a></>}
        </p>
        <p className="flex shrink-0 items-center gap-1 text-sm tabular-nums text-muted-foreground">
          {num(lang, p.done)}/{num(lang, p.total)}
          {p.done > 0 && (
            <button type="button" onClick={() => { if (window.confirm(t({ en: 'Clear every tick in this guide?', bn: 'এই গাইডের সব টিক মুছে ফেলবেন?', ar: 'هل تريد مسح كل العلامات في هذا الدليل؟' }))) useGuideTicks.getState().clear(slug) }} aria-label={t({ en: 'Clear all ticks', bn: 'সব টিক মুছুন', ar: 'مسح كل العلامات' })} className="grid size-11 place-items-center rounded-full hover:bg-accent hover:text-foreground">
              <RotateCcw className="size-4" aria-hidden />
            </button>
          )}
        </p>
      </div>
      <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-soft rtl:origin-right" style={{ transform: `scaleX(${p.total ? p.done / p.total : 0})` }} />
      </div>
    </section>
  )
}
