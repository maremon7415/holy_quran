'use client'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useExcused, useWorship } from '@/lib/stores/worship'
import type { Prayer, PrayerValue } from '@/lib/worship/codec'
import { shiftDay } from '@/lib/worship/day'
import { useWeek, type useWorshipDay } from '@/lib/worship/hooks'
import { isPrayed } from '@/lib/worship/insights'
import { EXTRAS, PRAYER_NAME, STATUS, W } from '@/lib/worship/text'
import { WORSHIP_HADITH } from '@/lib/worship/hadith'
import { LocationPicker } from '@/components/prayer/location-picker'
import { cn } from '@/lib/utils'
import { DayArch, Leaf, PrayerWindow, Star8, type WindowLook } from './window'
import { HadithLine, KeepHereSwitch, pill } from './bits'
import type { Words } from './use-w'

type Day = ReturnType<typeof useWorshipDay>
const CHOICES: PrayerValue[] = ['o', 'j', 'l', 'm', 'q']

export function WeekStrip({ d, w, onSelect }: { d: Day; w: Words; onSelect: (date: string | null) => void }) {
  const week = useWeek(d.open.date, d.date)
  const last = week[6].date
  const step = (by: number) => {
    const to = shiftDay(d.date, by)
    onSelect(to >= d.open.date ? null : to)
  }
  const nav = 'hidden size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30 sm:grid'
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={nav} onClick={() => step(-7)} aria-label={w.t(W.prevWeek)}><ChevronLeft className="size-4 rtl:rotate-180" /></button>
      <ul className="grid flex-1 grid-cols-7 sm:flex sm:flex-none sm:gap-1">
        {week.map((x) => {
          const on = x.date === d.date
          return (
            <li key={x.date}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${w.date(x.date, { weekday: 'long', day: 'numeric', month: 'long' })}. ${w.t(x.excused ? W.excused : W.prayedOf(x.prayed, w.n))}`}
                onClick={() => onSelect(x.date === d.open.date ? null : x.date)}
                className="flex w-full flex-col items-center gap-1 rounded-2xl py-1.5 transition-colors hover:bg-muted sm:w-12"
              >
                <span className={cn('text-[11px] leading-none', on ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{x.date === d.open.date ? w.t(W.today) : w.date(x.date, { weekday: 'short' })}</span>
                <DayArch prayed={x.prayed} excused={x.excused} fasted={x.fasted} selected={on} className="h-9 w-auto" />
                <span className={cn('text-xs tabular-nums leading-none', on ? 'font-semibold' : 'text-muted-foreground')}>{w.n(+x.date.slice(8))}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <button type="button" className={nav} disabled={last >= d.open.date} onClick={() => step(7)} aria-label={w.t(W.nextWeek)}><ChevronRight className="size-4 rtl:rotate-180" /></button>
    </div>
  )
}

const lookOf = (d: Day, p: Day['prayers'][number]): WindowLook => (p.value as PrayerValue | undefined) ?? (d.excused ? 'rest' : p.markable ? 'open' : 'coming')

function ArchButton({ d, p, w, active, onMark, onMore, onClose }: { d: Day; p: Day['prayers'][number]; w: Words; active: boolean; onMark: () => void; onMore: () => void; onClose: () => void }) {
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null)
  const held = useRef(false)
  const stop = () => {
    if (hold.current) clearTimeout(hold.current)
    hold.current = null
  }
  useEffect(() => stop, [])
  const name = w.t(p.prayer === 'dhuhr' && d.day.friday ? PRAYER_NAME.jumuah : PRAYER_NAME[p.prayer])
  const look = lookOf(d, p)
  const now = p.phase === 'now' && !d.excused
  const time = w.clock(p.window.at, d.tz)
  const status = p.value ? w.t(STATUS[p.value as PrayerValue].short) : null
  return (
    <button
      type="button"
      disabled={!p.markable}
      aria-expanded={active}
      aria-label={`${name}, ${p.value ? w.t(STATUS[p.value as PrayerValue].long) : p.markable ? w.t(d.excused ? W.excused : W.notMarked) : w.t(W.opensAt(time))}`}
      onPointerDown={(e) => {
        held.current = false
        if (e.button !== 0) return
        hold.current = setTimeout(() => {
          held.current = true
          navigator.vibrate?.(12)
          onMore()
        }, 420)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => {
        e.preventDefault()
        if (!held.current) onMore()
        held.current = true
      }}
      onClick={(e) => {
        // the click that follows a long press (keyboard clicks have no pointer before them)
        if (held.current && e.detail !== 0) return
        if (active) onClose()
        else if (p.value || d.excused) onMore()
        else onMark()
      }}
      className={cn('group flex min-w-0 flex-1 select-none flex-col items-center gap-2 rounded-t-[2rem] pb-1 [-webkit-touch-callout:none]', p.markable ? 'cursor-pointer' : 'cursor-default')}
    >
      <span className={cn('block w-full max-w-[128px] transition-transform duration-300 ease-out', p.markable && 'group-hover:-translate-y-0.5 group-active:scale-[0.97]', active && '-translate-y-1')}>
        <PrayerWindow prayer={p.prayer} look={look} now={now} className="w-full" />
      </span>
      <span className="flex w-full flex-col items-center gap-0.5">
        <span className={cn('text-[13px] leading-tight sm:text-[15px]', now || isPrayed(p.value) ? 'font-semibold text-foreground' : p.markable ? 'font-medium text-foreground' : 'text-muted-foreground')}>{name}</span>
        <span className={cn('whitespace-nowrap text-[11px] leading-tight tabular-nums sm:text-xs', p.value === 'j' ? 'font-medium text-gold' : 'text-muted-foreground')}>{status ?? time}</span>
      </span>
    </button>
  )
}

export function DayPanel({ d, w, witr }: { d: Day; w: Words; witr: boolean }) {
  const mark = useWorship((s) => s.markPrayer)
  const markField = useWorship((s) => s.mark)
  const setDay = useExcused((s) => s.setDay)
  const [more, setMore] = useState<Prayer | null>(null)
  const [place, setPlace] = useState(false)
  useEffect(() => setMore(null), [d.date])
  const sel = more ? d.prayers.find((p) => p.prayer === more && p.markable) : undefined
  const nameOf = (p: Prayer) => w.t(p === 'dhuhr' && d.day.friday ? PRAYER_NAME.jumuah : PRAYER_NAME[p])
  const untouched = useWorship((s) => Object.keys(s.days).length === 0)

  let line: string
  if (d.excused) line = w.t(W.excusedOn)
  else if (d.lateNight) line = w.t(W.lateNight)
  else if (untouched) line = w.t(W.hint)
  else if (d.isOpen && d.current) line = d.current.phase === 'now' ? w.t(W.openUntil(w.t(PRAYER_NAME[d.current.prayer]), w.clock(d.open.windows[d.current.prayer].end, d.tz))) : w.t(W.nextIs(w.t(PRAYER_NAME[d.current.prayer]), w.clock(d.open.windows[d.current.prayer].at, d.tz)))
  else line = w.t(W.prayedOf(d.prayed, w.n))

  return (
    <section aria-label={w.t(W.today)} className="relative overflow-hidden rounded-[2rem] border border-border bg-card">
      <div className="bg-pattern pointer-events-none absolute inset-0 [mask-image:linear-gradient(#000,transparent_70%)]" />
      <div className="relative px-3 pb-5 pt-7 sm:px-10 sm:pb-7 sm:pt-10">
        <div className="mx-auto flex max-w-[760px] items-end justify-between gap-2 sm:gap-6">
          {d.prayers.map((p) => (
            <ArchButton
              key={p.prayer} d={d} p={p} w={w} active={more === p.prayer}
              onMark={() => {
                mark(d.date, p.prayer, 'o')
                setMore(p.prayer)
              }}
              onMore={() => setMore(p.prayer)}
              onClose={() => setMore(null)}
            />
          ))}
        </div>

        <AnimatePresence initial={false} mode="wait">
          {sel ? (
            <motion.div key={sel.prayer} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }} role="group" aria-label={w.t(W.howWas(nameOf(sel.prayer)))} className="mx-auto mt-5 max-w-[640px]">
              <p className="mb-2.5 text-center text-sm text-muted-foreground">{w.t(W.howWas(nameOf(sel.prayer)))}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {CHOICES.map((v) => (
                  <button
                    key={v} type="button" aria-pressed={sel.value === v} className={pill(sel.value === v)}
                    onClick={() => {
                      mark(d.date, sel.prayer, v, witr)
                      setMore(null)
                    }}
                  >
                    {w.t(v === 'q' ? STATUS.q.long : STATUS[v].short)}
                  </button>
                ))}
                {sel.value ? <button type="button" className="h-10 rounded-full px-3 text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => { mark(d.date, sel.prayer, null); setMore(null) }}>{w.t(W.clear)}</button> : null}
              </div>
            </motion.div>
          ) : (
            <motion.p key="line" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="mx-auto mt-5 max-w-[46ch] text-balance text-center text-sm text-muted-foreground">{line}</motion.p>
          )}
        </AnimatePresence>

        {d.excused ? (
          <div className="mx-auto mt-5 max-w-[560px] space-y-4 border-t border-border pt-5">
            <p className="text-sm text-muted-foreground">{w.t(W.excusedAbout)}</p>
            <HadithLine h={WORSHIP_HADITH.excused} w={w} />
            <KeepHereSwitch w={w} />
          </div>
        ) : (
          <ul className="mx-auto mt-5 grid max-w-[640px] grid-cols-4 border-t border-border pt-3 sm:flex sm:justify-center sm:gap-x-3" aria-label={w.t(W.extras)}>
            {EXTRAS.map((x) => {
              const on = d.value(x.field) === 'y'
              return (
                <li key={x.field}>
                  <button type="button" role="checkbox" aria-checked={on} title={w.t(x.hint)} onClick={() => markField(d.date, x.field, on ? null : 'y')} className={cn('flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2 text-[13px] transition-colors hover:bg-muted sm:h-11 sm:flex-row sm:gap-2 sm:rounded-full sm:px-3 sm:py-0 sm:text-sm', on ? 'text-foreground' : 'text-muted-foreground')}>
                    <Star8 on={on} className="size-5 sm:size-[18px]" />
                    {w.t(x.name)}
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <div className="mx-auto mt-2 flex max-w-[640px] flex-wrap items-center justify-center gap-x-4 text-sm text-muted-foreground">
          <button type="button" aria-pressed={d.excused} onClick={() => { setDay(d.date, !d.excused); setMore(null) }} className="flex h-11 items-center gap-2 rounded-full px-3 transition-colors hover:bg-muted hover:text-foreground">
            <Leaf className="size-4" />
            {w.t(d.excused ? W.excusedUnmark : W.excusedMark)}
          </button>
        </div>
        {!d.located ? (
          <div className="mx-auto mt-2 max-w-[560px] text-center text-sm text-muted-foreground">
            <p>{w.t(W.noPlace)} <button type="button" className="font-medium text-primary underline-offset-4 hover:underline" onClick={() => setPlace(!place)} aria-expanded={place}>{w.t(W.setCity)}</button></p>
            {place ? <LocationPicker className="mt-3 text-start" compact /> : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
