/**
 * The tracker's picture: five arched windows that look out on the same mosque at the five times of day. A window is
 * dark until its prayer is marked, then the sky behind it lights up. Shapes and colours only, drawn as SVG by both the
 * website and the app, so the two always match.
 */
import type { Prayer } from './codec'

/** view box of one window */
export const WIN = { w: 60, h: 92 } as const

/** a pointed arch filling w × h, with softly rounded feet */
export function archPath(w: number, h: number, inset = 0): string {
  const x0 = inset
  const x1 = w - inset
  const top = inset * 1.15
  const bot = h - inset
  const W = x1 - x0
  const cx = w / 2
  const s = top + W * 0.62 // where the straight sides begin
  const r = Math.min(W * 0.1, 5)
  const f = (n: number) => Math.round(n * 100) / 100
  return `M${f(x0)} ${f(s)}C${f(x0)} ${f(s - W * 0.3)} ${f(cx - W * 0.2)} ${f(top + W * 0.16)} ${f(cx)} ${f(top)}C${f(cx + W * 0.2)} ${f(top + W * 0.16)} ${f(x1)} ${f(s - W * 0.3)} ${f(x1)} ${f(s)}V${f(bot - r)}Q${f(x1)} ${f(bot)} ${f(x1 - r)} ${f(bot)}H${f(x0 + r)}Q${f(x0)} ${f(bot)} ${f(x0)} ${f(bot - r)}Z`
}

/** dome, minaret and the ground they stand on (in WIN coordinates) */
export const SKYLINE = 'M-2 94V79H9V74.5H13C13 65.5 18.5 62.5 22 58.2C25.5 62.5 31 65.5 31 74.5H35V79H41V54.5H40V52.5H42V47.5L43.5 43L45 47.5V52.5H47V54.5H46V79H62V94Z'
/** a crescent about 14 wide, centred on 0 0 */
export const CRESCENT = 'M3.4 -6.6A7 7 0 1 0 6.8 2.4A5.6 5.6 0 0 1 3.4 -6.6Z'

export interface Scene {
  /** sky, top to horizon */
  sky: [string, string, string]
  land: string
  /** the light in the sky */
  body: { kind: 'sun' | 'moon'; x: number; y: number; r: number; color: string; glow: string }
  stars?: [number, number, number][]
}

export const SCENES: Record<Prayer, Scene> = {
  fajr: { sky: ['#26356b', '#7c6f9f', '#f0b48f'], land: '#1d2748', body: { kind: 'moon', x: 41, y: 33, r: 0.72, color: '#fdf1d8', glow: '#ffe9c4' }, stars: [[20, 38, 0.9], [27, 25, 0.7]] },
  dhuhr: { sky: ['#3f8fbd', '#8cc4d9', '#dcefee'], land: '#2c5f6e', body: { kind: 'sun', x: 30, y: 28, r: 6.4, color: '#fff6d6', glow: '#ffffff' } },
  asr: { sky: ['#c58a35', '#e9bd68', '#f8e6b8'], land: '#6d4a1f', body: { kind: 'sun', x: 42, y: 42, r: 6.4, color: '#fff3cc', glow: '#fff3cc' } },
  maghrib: { sky: ['#57305f', '#c25a55', '#f6a765'], land: '#3a1f3d', body: { kind: 'sun', x: 51, y: 72, r: 8, color: '#ffe0a3', glow: '#ffc07a' } },
  isha: { sky: ['#0d1533', '#1e2c5c', '#40548c'], land: '#080d22', body: { kind: 'moon', x: 22, y: 34, r: 0.95, color: '#f7edd0', glow: '#cfdcff' }, stars: [[38, 27, 0.9], [45, 41, 0.8], [33, 45, 0.7], [12, 48, 0.7], [30, 14, 0.7]] },
}

/** small neutral leaf for days of rest (24 × 24, stroked) */
export const LEAF = 'M5 19C4 11 9 5 19.5 4.5C20 15 14 20.5 6.5 18M5 19.5C7.5 14.5 10.5 11.5 14.5 9.5'
