'use client'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { useWorship } from '@/lib/stores/worship'
import { useOwed } from '@/lib/worship/hooks'
import { daysToFinish, estimateDays, PACES, PRAYER_KINDS, roughSpan } from '@/lib/worship/qada'
import type { QadaKind } from '@/lib/worship/state'
import { PACE_NAME, QADA_NAME, spanText, W } from '@/lib/worship/text'
import { cn } from '@/lib/utils'
import { Heading, headLink, pill, primaryBtn, quietBtn } from './bits'
import type { Words } from './use-w'

const fmt = (w: Words, x: number) => w.n(x.toLocaleString('en-US'))

export function Qada({ w }: { w: Words }) {
  const { owed, input, witr, pace, started } = useOwed()
  const count = useWorship((s) => s.countQada)
  const setPref = useWorship((s) => s.setPref)
  const [edit, setEdit] = useState(false)
  const kinds: QadaKind[] = witr ? [...PRAYER_KINDS, 'w'] : [...PRAYER_KINDS]
  const made = (ks: QadaKind[], label: string) => {
    const done = ks.filter((k) => owed[k] > 0)
    done.forEach((k) => count(k, 1, input))
    toast(label, { action: { label: w.t(W.undo), onClick: () => done.forEach((k) => count(k, -1, input)) } })
  }
  const days = daysToFinish(owed, pace)
  const any = owed.prayers > 0 || owed.z > 0

  return (
    <section>
      <Heading action={any || started ? <button type="button" className={headLink} onClick={() => setEdit(true)}>{w.t(W.qadaEdit)}</button> : null}>{w.t(W.qada)}</Heading>
      {!any ? (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">{w.t(started ? W.qadaClear : W.qadaIntro)}</p>
          {started ? null : <button type="button" className={quietBtn} onClick={() => setEdit(true)}>{w.t(W.qadaSet)}</button>}
        </div>
      ) : (
        <>
          {owed.prayers > 0 ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="flex items-baseline gap-2">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={owed.prayers} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.22 }} className="font-display text-5xl leading-none tabular-nums">{fmt(w, owed.prayers)}</motion.span>
                  </AnimatePresence>
                  <span className="text-sm text-muted-foreground">{w.t(W.qadaLeft(owed.prayers, w.n))}</span>
                </p>
                <button type="button" className={quietBtn} onClick={() => made(kinds, w.t(W.oneDay))}>{w.t(W.oneDay)}</button>
              </div>
              <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {kinds.map((k) => (
                  <li key={k}>
                    <button
                      type="button" disabled={owed[k] === 0} aria-label={`${w.t(W.qadaPrayed(w.t(QADA_NAME[k])))}. ${w.t(QADA_NAME[k])}: ${fmt(w, owed[k])}`}
                      onClick={() => made([k], w.t(W.qadaPrayed(w.t(QADA_NAME[k]))))}
                      className="group flex min-h-14 w-full items-center justify-between gap-2 rounded-2xl bg-surface-2 py-2 pe-2.5 ps-4 text-start transition-[background-color,transform] duration-200 enabled:hover:bg-accent enabled:active:scale-[0.98] disabled:opacity-50"
                    >
                      <span className="min-w-0">
                        <span className="block text-xs text-muted-foreground">{w.t(QADA_NAME[k])}</span>
                        <span className="block text-lg font-semibold leading-tight tabular-nums">{fmt(w, owed[k])}</span>
                      </span>
                      <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition-colors group-enabled:group-hover:border-primary group-enabled:group-hover:bg-primary group-enabled:group-hover:text-primary-foreground"><Check className="size-4" /></span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-6" role="group" aria-label={w.t(W.pace)}>
                <div className="flex flex-wrap gap-2">
                  {PACES.map((p) => <button key={p} type="button" aria-pressed={p === pace} className={pill(p === pace)} onClick={() => setPref('pace', p)}>{w.t(PACE_NAME[p])}</button>)}
                </div>
                <p className="mt-3 text-sm" aria-live="polite">{w.t(W.finishes(w.t(spanText(roughSpan(days), w.n))))}</p>
              </div>
            </>
          ) : null}
          {owed.z > 0 ? (
            <div className={cn('flex flex-wrap items-center justify-between gap-3', owed.prayers > 0 && 'mt-6 border-t border-border pt-5')}>
              <p className="flex items-baseline gap-2"><span className="font-display text-3xl tabular-nums">{fmt(w, owed.z)}</span><span className="text-sm text-muted-foreground">{w.t(W.qadaFasts)}</span></p>
              <button type="button" className={quietBtn} onClick={() => made(['z'], w.t(W.qadaFastDone))}>{w.t(W.qadaFastDone)}</button>
            </div>
          ) : null}
        </>
      )}
      <p className="mt-5 text-xs leading-relaxed text-muted-foreground">{w.t(W.askScholar)}</p>
      {edit ? <Setup onClose={() => setEdit(false)} w={w} /> : null}
    </section>
  )
}

function Stepper({ label, hint, value, max, onChange, w }: { label: string; hint?: string; value: number; max: number; onChange: (n: number) => void; w: Words }) {
  const b = 'grid size-10 place-items-center rounded-full border border-border transition-colors hover:bg-muted disabled:opacity-30'
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="min-w-0 text-sm">{label}{hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}</span>
      <span className="flex shrink-0 items-center gap-1">
        <button type="button" className={b} disabled={value <= 0} onClick={() => onChange(value - 1)} aria-label={`${label} −1`}><Minus className="size-4" /></button>
        <output className="w-9 text-center text-lg font-semibold tabular-nums">{w.n(value)}</output>
        <button type="button" className={b} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`${label} +1`}><Plus className="size-4" /></button>
      </span>
    </div>
  )
}

function Setup({ onClose, w }: { onClose: () => void; w: Words }) {
  const { owed, witr } = useOwed()
  const setQada = useWorship((s) => s.setQada)
  const setPref = useWorship((s) => s.setPref)
  const ALL: QadaKind[] = [...PRAYER_KINDS, 'w', 'z']
  const [from] = useState(() => Object.fromEntries(ALL.map((k) => [k, owed[k]])) as Record<QadaKind, number>)
  const [v, setV] = useState(from)
  const [est, setEst] = useState({ years: 0, months: 0, excusedPerMonth: 0 })
  const [which, setWhich] = useState<QadaKind[]>([...PRAYER_KINDS, 'w'])
  const days = estimateDays(est)
  const kinds = ALL.filter((k) => k !== 'w' || witr)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[88dvh] gap-6 overflow-y-auto rounded-3xl">
        <DialogTitle className="pe-6 font-display text-xl">{w.t(W.qadaSet)}</DialogTitle>
        <div className="space-y-3 rounded-2xl bg-surface-2 p-4">
          <p className="text-sm text-muted-foreground">{w.t(W.estimateHelp)}</p>
          <Stepper label={w.t(W.years)} value={est.years} max={80} onChange={(years) => setEst({ ...est, years })} w={w} />
          <Stepper label={w.t(W.months)} value={est.months} max={11} onChange={(months) => setEst({ ...est, months })} w={w} />
          <Stepper label={w.t(W.monthlyRest)} hint={w.t(W.monthlyRestHint)} value={est.excusedPerMonth} max={15} onChange={(excusedPerMonth) => setEst({ ...est, excusedPerMonth })} w={w} />
          <div role="group" aria-label={w.t(W.which)} className="flex flex-wrap gap-1.5 pt-1">
            {kinds.filter((k) => k !== 'z').map((k) => {
              const on = which.includes(k)
              return <button key={k} type="button" aria-pressed={on} className={cn(pill(on), 'h-9 px-3')} onClick={() => setWhich(on ? which.filter((x) => x !== k) : [...which, k])}>{w.t(QADA_NAME[k])}</button>
            })}
          </div>
          <button type="button" className={cn(quietBtn, 'w-full bg-card')} disabled={!days || !which.length} onClick={() => setV({ ...v, ...Object.fromEntries(which.map((k) => [k, days])) })}>
            {days ? w.t(W.takeEstimate(fmt(w, days))) : w.t(W.estimate)}
          </button>
        </div>
        <div>
          <p className="text-sm font-medium">{w.t(W.numbers)}</p>
          <p className="mb-3 text-xs text-muted-foreground">{w.t(W.numbersHelp)}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {kinds.map((k) => (
              <label key={k} className="text-xs text-muted-foreground">
                {w.t(QADA_NAME[k])}
                <input
                  inputMode="numeric" value={v[k] === 0 ? '' : w.n(v[k])} placeholder={w.n(0)}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    const x = e.target.value.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c))).replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/\D/g, '')
                    setV({ ...v, [k]: Math.min(99999, Number(x)) })
                  }}
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-base font-semibold tabular-nums text-foreground"
                />
              </label>
            ))}
          </div>
        </div>
        <label className="flex cursor-pointer items-start justify-between gap-4 text-sm">
          <span><span className="block font-medium">{w.t(W.witrToo)}</span><span className="block text-xs text-muted-foreground">{w.t(W.witrNote)}</span></span>
          <Switch checked={witr} onCheckedChange={(x) => setPref('witr', x)} className="mt-0.5" />
        </label>
        <button
          type="button" className={primaryBtn}
          onClick={() => {
            // only what was changed: a new number starts that prayer's count again on every device
            const changed = Object.fromEntries(kinds.filter((k) => v[k] !== from[k]).map((k) => [k, v[k]]))
            if (Object.keys(changed).length) setQada(changed)
            onClose()
          }}
        >{w.t(W.save)}</button>
      </DialogContent>
    </Dialog>
  )
}
