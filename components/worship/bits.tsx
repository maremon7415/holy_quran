'use client'
import Link from '@/lib/i18n/link'
import { Switch } from '@/components/ui/switch'
import { useExcused } from '@/lib/stores/worship'
import { isSharing } from '@/lib/worship/excused'
import { hadithRef } from '@/lib/worship/hadith'
import { W } from '@/lib/worship/text'
import { cn } from '@/lib/utils'
import type { Words } from './use-w'

export const pill = (on: boolean) =>
  cn('h-10 rounded-full border px-4 text-sm transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97]', on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:border-primary/40')
export const primaryBtn = 'inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[transform,opacity] duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-40'
export const quietBtn = 'inline-flex h-11 items-center justify-center rounded-full border border-border px-5 text-sm font-medium transition-colors hover:bg-muted'

export function Heading({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex min-h-11 items-center justify-between gap-3 border-b border-border pb-2">
      <h2 className="font-display text-xl sm:text-2xl">{children}</h2>
      {action}
    </div>
  )
}
export const headLink = '-me-3 h-10 shrink-0 rounded-full px-3 text-sm font-medium text-primary transition-colors hover:bg-accent'

export function HadithLine({ h, w, className }: { h: { c: string; n: number; en: string; bn: string; ar: string }; w: Words; className?: string }) {
  const r = hadithRef(h)
  return (
    <p className={cn('text-sm leading-relaxed text-muted-foreground', className)}>
      {w.t(h)}{' '}
      <Link href={r.href} className="whitespace-nowrap text-gold underline-offset-4 hover:underline">{w.t(r.book)} {w.n(h.n)}</Link>
    </p>
  )
}

/** "Keep on this device only": on by default, and really keeps excused days out of sync (lib/worship/excused.ts) */
export function KeepHereSwitch({ w }: { w: Words }) {
  const sharing = useExcused((s) => isSharing(s))
  const setShare = useExcused((s) => s.setShare)
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 text-sm">
      <span>
        <span className="block font-medium">{w.t(W.keepHere)}</span>
        <span className="mt-1 block leading-relaxed text-muted-foreground">{w.t(sharing ? W.keepHereOff : W.keepHereOn)}</span>
      </span>
      <Switch checked={!sharing} onCheckedChange={(v) => setShare(!v)} className="mt-0.5" />
    </label>
  )
}
