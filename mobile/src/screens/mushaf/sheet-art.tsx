/**
 * Everything printed on a page except the words: paper, frame, ornaments, the arches of the two opening pages, surah banners. Original line
 * ornaments, the same drawings as components/mushaf/ornaments.tsx and mushaf.css on the website. One static <Svg> per page.
 */
import { memo } from 'react'
import { Image, View } from 'react-native'
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import type { PageMetrics } from '@/features/mushaf/leaf'
import type { Paper } from '@/features/mushaf/paper'

const GRAIN = require('@/assets/mushaf/grain.png')

const f = (n: number) => Math.round(n * 100) / 100

/** The interlaced band along one side of the frame, `len` long and `b` wide, as one path of strokes and one of filled dots. */
function band(len: number, b: number, vertical: boolean) {
  const n = Math.max(1, Math.round(len / (2 * b)))
  const sx = len / n / 48
  const sy = b / 24
  const p = (x: number, y: number) => (vertical ? `${f(y * sy)} ${f(x * sx)}` : `${f(x * sx)} ${f(y * sy)}`)
  let rails = `M${p(0, 1.2)}L${p(48 * n, 1.2)}M${p(0, 22.8)}L${p(48 * n, 22.8)}`
  let fill = ''
  for (let i = 0; i < n; i++) {
    const o = i * 48
    rails += `M${p(o, 12)}C${p(o + 8, 2.5)} ${p(o + 16, 2.5)} ${p(o + 24, 12)}C${p(o + 32, 21.5)} ${p(o + 40, 21.5)} ${p(o + 48, 12)}`
    rails += `M${p(o, 12)}C${p(o + 8, 21.5)} ${p(o + 16, 21.5)} ${p(o + 24, 12)}C${p(o + 32, 2.5)} ${p(o + 40, 2.5)} ${p(o + 48, 12)}`
    for (const c of [12, 36]) fill += `M${p(o + c, 8.2)}L${p(o + c + 3.8, 12)}L${p(o + c, 15.8)}L${p(o + c - 3.8, 12)}Z`
    for (const y of [4.6, 19.4]) fill += `M${p(o + 24, y - 1.3)}L${p(o + 25.3, y)}L${p(o + 24, y + 1.3)}L${p(o + 22.7, y)}Z`
  }
  return { rails, fill }
}

/** Scales the points of an absolute M / C / H / Z path, so the strokes keep their width. */
function stretch(d: string, sx: number, sy: number) {
  return d.replace(/([MCH])([^MCHZ]*)/g, (_, c: string, args: string) => {
    const v = args.trim().split(/[\s,]+/).map(Number)
    return c + v.map((n, i) => f(n * (c === 'H' || i % 2 === 0 ? sx : sy))).join(' ')
  })
}

const ARCH = [
  'M0 88H60C110 88 118 58 150 46C176 36 188 24 200 4C212 24 224 36 250 46C282 58 290 88 340 88H400',
  'M30 88C96 82 116 66 150 55C178 46 190 36 200 20C210 36 222 46 250 55C284 66 304 82 370 88',
  'M200 30C208 44 214 50 226 58C214 60 206 66 200 78C194 66 186 60 174 58C186 50 192 44 200 30Z',
  'M150 88C152 74 164 68 178 70M250 88C248 74 236 68 222 70M110 88C114 78 126 74 138 74M290 88C286 78 274 74 262 74',
]

const Arch = ({ x, y, w, h, flip, p }: { x: number; y: number; w: number; h: number; flip?: boolean; p: Paper }) => (
  <G transform={flip ? `matrix(1 0 0 -1 ${x} ${y + h})` : `matrix(1 0 0 1 ${x} ${y})`} stroke={p.gilt} fill="none">
    <Path d={stretch(ARCH[0], w / 400, h / 90)} strokeWidth={2} fill={p.tint} />
    <Path d={stretch(ARCH[1], w / 400, h / 90)} strokeWidth={1} opacity={0.7} />
    <Path d={stretch(ARCH[2], w / 400, h / 90)} strokeWidth={1.4} fill={p.gilt} fillOpacity={0.22} />
    <Path d={stretch(ARCH[3], w / 400, h / 90)} strokeWidth={1.2} />
  </G>
)

const Corner = ({ x, y, size, p }: { x: number; y: number; size: number; p: Paper }) => (
  <G transform={`matrix(${size / 40} 0 0 ${size / 40} ${x} ${y})`} stroke={p.gilt} fill="none">
    <Rect x={1.5} y={1.5} width={37} height={37} fill={p.paper} strokeWidth={1.6} />
    <Rect x={9.5} y={9.5} width={21} height={21} fill={p.tint} strokeWidth={1.5} />
    <Path d="M20 5.15L34.85 20L20 34.85L5.15 20Z" fill={p.tint} strokeWidth={1.5} />
    <Circle cx={20} cy={20} r={4.4} fill={p.gilt} fillOpacity={0.55} stroke="none" />
  </G>
)

/** `spine`: the side of the page that is bound, where the paper bends into the gutter */
export const SheetArt = memo(function SheetArt({ m, p, spine, id, blank }: { m: PageMetrics; p: Paper; spine: 'left' | 'right'; id: string; /** the empty back of a single page */ blank?: boolean }) {
  const { w, h, fx, fy, fw, fh, b } = m
  const g = p.gilt
  // padding box of the frame, inside its 1.5 px line
  const x = fx + 1.5
  const y = fy + 1.5
  const iw = fw - 3
  const ih = fh - 3
  const top = blank ? null : band(iw - 2 * b, b, false)
  const side = blank ? null : band(ih - 2 * b, b, true)
  const c = b + 2
  const u = b / 24
  const nh = m.head * 0.78
  const nw = (nh * 120) / 44
  const archH = ih * 0.135
  const ruleIn = b + 1
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, backgroundColor: p.paper }}>
      <Image source={GRAIN} resizeMode="repeat" fadeDuration={0} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }} />
      <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <RadialGradient id={`e${id}`} gradientUnits="userSpaceOnUse" cx={0} cy={0} fx={0} fy={0} r={1} gradientTransform={`matrix(${w * 1.2} 0 0 ${h * 0.9} ${w / 2} ${h * 0.42})`}>
            <Stop offset={0.55} stopColor={p.edge} stopOpacity={0} />
            <Stop offset={1} stopColor={p.edge} stopOpacity={0.75} />
          </RadialGradient>
          <LinearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1={spine === 'right' ? w : 0} y1={0} x2={spine === 'right' ? 0 : w} y2={0}>
            <Stop offset={0} stopColor={`rgb(${p.shade})`} stopOpacity={0.3 * p.shadeK} />
            <Stop offset={0.03} stopColor={`rgb(${p.shade})`} stopOpacity={0.1 * p.shadeK} />
            <Stop offset={0.11} stopColor={`rgb(${p.shade})`} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={w} height={h} fill={`url(#e${id})`} />
        {top && side ? (
          <G fill="none" stroke={g}>
            <Rect x={fx - 3} y={fy - 3} width={fw + 6} height={fh + 6} strokeWidth={1} />
            <Rect x={fx + 0.75} y={fy + 0.75} width={fw - 1.5} height={fh - 1.5} strokeWidth={1.5} />
            {/* ground of the band */}
            <Path d={`M${x} ${y}h${iw}v${ih}h${-iw}ZM${x + ruleIn} ${y + ruleIn}v${ih - 2 * ruleIn}h${iw - 2 * ruleIn}v${-(ih - 2 * ruleIn)}Z`} fill={p.tint} fillRule="evenodd" stroke="none" />
            <G opacity={0.86}>
              {[y, y + ih - b].map((ty) => (
                <G key={ty} transform={`translate(${x + b} ${ty})`}>
                  <Path d={top.rails} strokeWidth={1.6 * u} />
                  <Path d={top.fill} fill={g} stroke="none" />
                </G>
              ))}
              {[x, x + iw - b].map((tx) => (
                <G key={tx} transform={`translate(${tx} ${y + b})`}>
                  <Path d={side.rails} strokeWidth={1.6 * u} />
                  <Path d={side.fill} fill={g} stroke="none" />
                </G>
              ))}
            </G>
            <Rect x={x + ruleIn + 0.75} y={y + ruleIn + 0.75} width={iw - 2 * ruleIn - 1.5} height={ih - 2 * ruleIn - 1.5} strokeWidth={1.5} />
            <Rect x={x + ruleIn + 4.35} y={y + ruleIn + 4.35} width={iw - 2 * ruleIn - 8.7} height={ih - 2 * ruleIn - 8.7} strokeWidth={0.7} opacity={0.6} />
            {[x - 1, x + iw + 1 - c].map((cx) => [y - 1, y + ih + 1 - c].map((cy) => <Corner key={`${cx}-${cy}`} x={cx} y={cy} size={c} p={p} />))}
            {m.opening ? (
              <>
                <Arch x={x + b + 4} y={y + b + 4} w={iw - 2 * b - 8} h={archH} p={p} />
                <Arch flip x={x + b + 4} y={y + ih - b - 4 - archH} w={iw - 2 * b - 8} h={archH} p={p} />
              </>
            ) : null}
            {/* page number medallion */}
            <G transform={`matrix(${nh / 44} 0 0 ${nh / 44} ${w / 2 - nw / 2} ${h - m.padB - m.head / 2 - nh / 2 + 1})`}>
              <Path d="M22 22C32 6 42 4 60 4S88 6 98 22C88 38 78 40 60 40S32 38 22 22Z" fill={p.tint} strokeWidth={1.6} />
              <Path d="M22 22H4M98 22H116" strokeWidth={1.4} strokeLinecap="round" />
              <Path d="M22 22l-5-4-5 4 5 4zM98 22l5-4 5 4-5 4z" fill={g} fillOpacity={0.5} strokeWidth={1} />
            </G>
          </G>
        ) : (
          <G fill="none" stroke={g} opacity={0.13}>
            <Rect x={w * 0.04} y={h * 0.042} width={w * 0.92} height={h * 0.916} strokeWidth={1.5} />
            <Rect x={w * 0.04 - 5} y={h * 0.042 - 5} width={w * 0.92 + 10} height={h * 0.916 + 10} strokeWidth={1} />
          </G>
        )}
        {blank ? null : <Rect x={0} y={0} width={w} height={h} fill={`url(#g${id})`} />}
      </Svg>
    </View>
  )
})

const END = [
  'M4 6H70C84 6 84 26 98 34C110 41 116 46 116 50C116 54 110 59 98 66C84 74 84 94 70 94H4Z',
  'M10 12H66C78 12 79 30 92 38C102 44 108 48 108 50C108 52 102 56 92 62C79 70 78 88 66 88H10Z',
  'M0-13.5C5-7 5-5 0 0C-5-5-5-7 0-13.5ZM0 13.5C5 7 5 5 0 0C-5 5-5 7 0 13.5ZM-13.5 0C-7-5-5-5 0 0C-5 5-7 5-13.5 0ZM13.5 0C7-5 5-5 0 0C5 5 7 5 13.5 0Z',
  'M14 18C22 18 27 22 27 30C19 30 14 26 14 18ZM14 82C22 82 27 78 27 70C19 70 14 74 14 82Z',
  'M70 26C74 32 78 36 86 41M70 74C74 68 78 64 86 59',
]

/** Banner around a surah's name. */
export const Banner = memo(function Banner({ w, h, p, id }: { w: number; h: number; p: Paper; id: string }) {
  const s = h / 100
  const ew = 120 * s - 1
  const x0 = ew * 0.97
  const x1 = w - x0
  const y0 = h * 0.06
  const y1 = h * 0.94
  const end = (
    <>
      <Path d={END[0]} fill={p.tint} strokeWidth={2.2} />
      <Path d={END[1]} strokeWidth={1} opacity={0.7} />
      <G transform="translate(48 50)" strokeWidth={1.8}>
        <Rect x={-19} y={-19} width={38} height={38} />
        <Path d="M0-26.87L26.87 0L0 26.87L-26.87 0Z" />
        <Circle r={13.5} />
        <Path d={END[2]} fill={p.gilt} fillOpacity={0.28} strokeWidth={1.2} />
      </G>
      <G strokeWidth={1.3} opacity={0.85}>
        <Path d={END[3]} fill={p.gilt} fillOpacity={0.25} />
        <Path d={END[4]} />
      </G>
    </>
  )
  return (
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <LinearGradient id={`b${id}`} gradientUnits="userSpaceOnUse" x1={x0} y1={0} x2={x1} y2={0}>
          <Stop offset={0} stopColor={p.tint} stopOpacity={0} />
          <Stop offset={0.12} stopColor={p.tint} stopOpacity={1} />
          <Stop offset={0.88} stopColor={p.tint} stopOpacity={1} />
          <Stop offset={1} stopColor={p.tint} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <G stroke={p.gilt} fill="none">
        <Rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={`url(#b${id})`} stroke="none" />
        <Path d={`M${x0} ${y0 + 0.8}H${x1}M${x0} ${y1 - 0.8}H${x1}`} strokeWidth={1.6} />
        <Path d={`M${x0} ${y0 + 3.4}H${x1}M${x0} ${y1 - 3.4}H${x1}`} strokeWidth={0.6} />
        <G transform={`matrix(${-s} 0 0 ${s} ${120 * s} 0)`}>{end}</G>
        <G transform={`matrix(${s} 0 0 ${s} ${w - 120 * s} 0)`}>{end}</G>
      </G>
    </Svg>
  )
})
