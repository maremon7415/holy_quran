/** Paper, ink and gilt of the book for each of the six themes: the same mixes as components/mushaf/mushaf.css on the website. Pure. */
import type { Palette } from '../../theme/palettes'

type V3 = [number, number, number]
const hex = (h: string): V3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as V3
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

function toLab(h: string): V3 {
  const [r, g, b] = hex(h).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function toHex([L, a, b]: V3): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
  return `#${rgb.map((c) => Math.round(255 * Math.min(1, Math.max(0, gam(Math.max(0, c))))).toString(16).padStart(2, '0')).join('')}`
}
/** CSS `color-mix(in oklab, a p%, b)` */
export function mix(a: string, p: number, b: string): string {
  const x = toLab(a)
  const y = toLab(b)
  const t = p / 100
  return toHex([0, 1, 2].map((i) => x[i] * t + y[i] * (1 - t)) as V3)
}
const rgba = (h: string, a: number) => `rgba(${hex(h).map((c) => Math.round(c * 255)).join(',')},${a})`

export interface Paper {
  paper: string
  /** darker paper towards the edges */
  edge: string
  ink: string
  gilt: string
  tint: string
  /** behind the recited or selected ayah */
  mark: string
  word: string
  /** rgb triplet and strength of every shadow on the paper */
  shade: string
  shadeK: number
  /** strength of the light on the bend */
  light: number
}

const cache = new Map<string, Paper>()
export function paperOf(c: Palette): Paper {
  const hit = cache.get(c.name)
  if (hit) return hit
  const gilt = c.dark ? c.gold : mix(c.gold, 82, '#d9a63a')
  let paper: string
  let edge: string
  if (c.name === 'sand') [paper, edge] = ['#fbf3df', '#f0e0ba']
  else if (c.name === 'paper') [paper, edge] = ['#f5ead0', '#e6d3a9']
  else if (c.name === 'black') [paper, edge] = ['#0d0c09', '#1a1710']
  else if (c.dark) [paper, edge] = [mix(c.card, 91, '#d9b56a'), mix(c.card, 80, '#b08d4a')]
  else [paper, edge] = [mix(c.card, 74, '#f3e3bd'), mix(c.card, 52, '#e9d4a4')]
  const out: Paper = { paper, edge, ink: c.arabic, gilt, tint: mix(gilt, 13, paper), mark: rgba(gilt, 0.26), word: c.wordActive, shade: c.dark ? '0,0,0' : '60,42,18', shadeK: c.dark ? 0.9 : 0.62, light: c.dark ? 0.1 : 0.55 }
  cache.set(c.name, out)
  return out
}
