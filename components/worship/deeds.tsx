'use client'
import { useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import Link from '@/lib/i18n/link'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useWorship } from '@/lib/stores/worship'
import { CUSTOM_NAME_MAX, customDeeds, DEEDS, deedOn, toggledDeed } from '@/lib/worship/deeds'
import type { useWorshipDay } from '@/lib/worship/hooks'
import { WORSHIP_HADITH } from '@/lib/worship/hadith'
import { W } from '@/lib/worship/text'
import { cn } from '@/lib/utils'
import { HadithLine, Heading, headLink, pill, primaryBtn } from './bits'
import type { Words } from './use-w'

const Tick = ({ on, auto }: { on: boolean; auto?: boolean }) => (
  <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border transition-colors duration-200', on ? (auto ? 'border-primary/40 bg-accent text-primary' : 'border-primary bg-primary text-primary-foreground') : 'border-border')}>
    <Check className={cn('size-3.5 transition-[opacity,transform] duration-200', on ? 'scale-100 opacity-100' : 'scale-50 opacity-0')} strokeWidth={3} />
  </span>
)

export function Deeds({ d, w }: { d: ReturnType<typeof useWorshipDay>; w: Words }) {
  const mark = useWorship((s) => s.mark)
  const [edit, setEdit] = useState(false)
  return (
    <section>
      <Heading action={<button type="button" className={headLink} onClick={() => setEdit(true)}>{w.t(W.whichDeeds)}</button>}>{w.t(W.deeds)}</Heading>
      {d.deeds.length ? (
        <ul className="-mx-2">
          {d.deeds.map(({ deed, state }) => (
            <li key={deed.key} className="flex items-center">
              <button type="button" role="checkbox" aria-checked={state !== 'open'} onClick={() => mark(d.date, deed.field, toggledDeed(state, !!deed.auto))} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2 text-start transition-colors hover:bg-muted">
                <Tick on={state !== 'open'} auto={state === 'auto'} />
                <span className="min-w-0">
                  <span className="block truncate">{w.t(deed.name)}</span>
                  {state === 'auto' ? <span className="block text-xs text-muted-foreground">{w.t(W.deedAuto)}</span> : null}
                </span>
              </button>
              {deed.href && state === 'open' && d.isOpen ? <Link href={deed.href} className="rounded-full px-3 py-2.5 text-sm text-primary underline-offset-4 hover:underline" aria-label={`${w.t(W.open)}: ${w.t(deed.name)}`}>{w.t(W.open)}</Link> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{w.t(W.noDeeds)}</p>
      )}
      <HadithLine h={WORSHIP_HADITH.constant} w={w} className="mt-4" />
      <DeedPicker open={edit} onOpenChange={setEdit} w={w} />
    </section>
  )
}

function DeedPicker({ open, onOpenChange, w }: { open: boolean; onOpenChange: (o: boolean) => void; w: Words }) {
  const prefs = useWorship((s) => s.prefs)
  const setPref = useWorship((s) => s.setPref)
  const add = useWorship((s) => s.addDeed)
  const remove = useWorship((s) => s.removeDeed)
  const [name, setName] = useState('')
  const own = customDeeds({ prefs })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-3xl">
        <DialogTitle className="font-display text-xl">{w.t(W.whichDeeds)}</DialogTitle>
        <p className="text-sm text-muted-foreground">{w.t(W.few)}</p>
        <div className="flex flex-wrap gap-2">
          {DEEDS.map((x) => {
            const on = deedOn({ prefs }, x)
            return <button key={x.key} type="button" aria-pressed={on} className={pill(on)} onClick={() => setPref(x.key, !on)}>{w.t(x.name)}</button>
          })}
        </div>
        {own.length ? (
          <ul className="divide-y divide-border border-y border-border">
            {own.map((x) => (
              <li key={x.key} className="flex items-center justify-between gap-2 py-1 text-sm">
                <span className="min-w-0 break-words">{x.name.en}</span>
                <button type="button" className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted" onClick={() => remove(x.key)} aria-label={`${w.t(W.remove)}: ${x.name.en}`}><X className="size-4" /></button>
              </li>
            ))}
          </ul>
        ) : null}
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (add(name)) setName('') }}>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={CUSTOM_NAME_MAX} placeholder={w.t(W.deedPlaceholder)} aria-label={w.t(W.deedOwn)} className="h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-base sm:text-sm" />
          <button type="submit" disabled={!name.trim()} className={cn(primaryBtn, 'px-4')} aria-label={w.t(W.deedOwn)}><Plus className="size-5" /></button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
