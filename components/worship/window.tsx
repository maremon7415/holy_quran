'use client'
import { useId } from 'react'
import { archPath, CRESCENT, LEAF, SCENES, SKYLINE, WIN } from '@/lib/worship/scene'
import type { Prayer } from '@/lib/worship/codec'
import { cn } from '@/lib/utils'

export type WindowLook = 'open' | 'coming' | 'rest' | 'o' | 'j' | 'l' | 'm' | 'q'

const OUTER = archPath(WIN.w, WIN.h, 0.75)
const INNER = archPath(WIN.w, WIN.h, 4.5)

/** One arched window. The sky behind it fades in when the prayer is marked (`o`, `j`, `l`). */
export function PrayerWindow({ prayer, look, now, className }: { prayer: Prayer; look: WindowLook; now?: boolean; className?: string }) {
  const id = useId().replace(/[^\w-]/g, '')
  const s = SCENES[prayer]
  const lit = look === 'o' || look === 'j' || look === 'l'
  const b = s.body
  return (
    <svg viewBox={`-2 -2 ${WIN.w + 4} ${WIN.h + 4}`} className={cn('block overflow-visible', className)} aria-hidden>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.08" stopColor={s.sky[0]} />
          <stop offset="0.52" stopColor={s.sky[1]} />
          <stop offset="0.86" stopColor={s.sky[2]} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={b.glow} stopOpacity="0.75" />
          <stop offset="1" stopColor={b.glow} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}c`}><path d={INNER} /></clipPath>
      </defs>
      {/* frame */}
      <path
        d={OUTER}
        fill={look === 'coming' ? 'transparent' : 'var(--surface-2)'}
        stroke={look === 'j' ? 'var(--gold)' : look === 'm' || look === 'q' ? 'var(--muted-foreground)' : now ? 'var(--primary)' : 'var(--arch-line)'}
        strokeOpacity={look === 'm' || look === 'q' ? 0.55 : 1}
        strokeWidth={look === 'j' ? 2 : now && !lit ? 1.8 : 1.25}
        strokeDasharray={look === 'm' || look === 'q' ? '3.5 3' : undefined}
        className="transition-[stroke] duration-300"
      />
      <g clipPath={`url(#${id}c)`}>
        {/* the same view by night, before its prayer */}
        {look === 'rest' ? null : <path d={SKYLINE} fill="var(--foreground)" opacity={look === 'coming' ? 0.05 : 0.1} />}
        <g className="transition-opacity duration-700 ease-out" style={{ opacity: look === 'l' ? 0.72 : lit ? 1 : 0 }}>
          <rect x="-2" y="-2" width={WIN.w + 4} height={WIN.h + 4} fill={`url(#${id}s)`} />
          {s.stars?.map(([x, y, r]) => <circle key={`${x}`} cx={x} cy={y} r={r} fill="#fff" opacity="0.85" />)}
          <circle cx={b.x} cy={b.y} r="26" fill={`url(#${id}g)`} />
          <g className="transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" style={{ transform: `translateY(${lit ? 0 : prayer === 'maghrib' ? -14 : 16}px)` }}>
            {b.kind === 'sun' ? <circle cx={b.x} cy={b.y} r={b.r} fill={b.color} /> : <path d={CRESCENT} transform={`translate(${b.x} ${b.y}) scale(${b.r})`} fill={b.color} />}
          </g>
          <path d={SKYLINE} fill={s.land} />
        </g>
        {look === 'rest' ? <path d={LEAF} transform="translate(18 41)" fill="none" stroke="var(--muted-foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /> : null}
      </g>
      {lit ? <path d={INNER} fill="none" stroke={look === 'j' ? 'var(--gold)' : 'rgb(0 0 0 / 0.18)'} strokeWidth="0.75" /> : null}
    </svg>
  )
}

const MINI = archPath(24, 32, 1)
/** A whole day as one small arch, filled from the ground up by the prayers of that day. */
export function DayArch({ prayed, excused, future, fasted, selected, className }: { prayed: number; excused?: boolean; future?: boolean; fasted?: boolean; selected?: boolean; className?: string }) {
  const id = useId().replace(/[^\w-]/g, '')
  const h = [0, 0.26, 0.42, 0.57, 0.73, 1][prayed] * 32
  return (
    <svg viewBox="0 0 24 32" className={cn('block', className)} aria-hidden>
      <clipPath id={id}><path d={MINI} /></clipPath>
      <path d={MINI} fill="var(--surface-2)" opacity={future ? 0.45 : 1} />
      <g clipPath={`url(#${id})`}>
        <rect x="0" y="0" width="24" height="32" fill="var(--arch-lit)" className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ transform: `translateY(${32 - h}px)` }} />
        {excused ? <path d={LEAF} transform="translate(5.4 11) scale(0.55)" fill="none" stroke={prayed > 2 ? 'var(--arch-ink)' : 'var(--muted-foreground)'} strokeWidth="2.4" strokeLinecap="round" /> : null}
      </g>
      <path d={MINI} fill="none" stroke={selected ? 'var(--primary)' : prayed === 5 ? 'var(--arch-lit)' : 'var(--arch-line)'} strokeWidth={selected ? 2 : 1} opacity={future ? 0.6 : 1} />
      {fasted ? <path d={CRESCENT} transform="translate(12 22) scale(0.62)" fill={prayed > 1 ? 'var(--arch-ink)' : 'var(--gold)'} /> : null}
    </svg>
  )
}

/** eight-pointed star that lights when a voluntary prayer is ticked */
export function Star8({ on, className }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden>
      <path d="M10 1L12.6 3.7L16.4 3.6L16.3 7.4L19 10L16.3 12.6L16.4 16.4L12.6 16.3L10 19L7.4 16.3L3.6 16.4L3.7 12.6L1 10L3.7 7.4L3.6 3.6L7.4 3.7Z" fill={on ? 'var(--arch-lit)' : 'none'} stroke={on ? 'var(--arch-lit)' : 'currentColor'} strokeWidth="1.2" strokeLinejoin="round" className="transition-[fill] duration-300" />
    </svg>
  )
}
export function Leaf({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={LEAF} /></svg>
  )
}
export function Crescent({ className }: { className?: string }) {
  return <svg viewBox="-8 -8 16 16" className={className} fill="currentColor" aria-hidden><path d={CRESCENT} /></svg>
}
