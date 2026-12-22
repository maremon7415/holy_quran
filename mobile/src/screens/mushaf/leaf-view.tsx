/**
 * One page of the open book as a piece of paper: where it lies, how it is cut by the fold and the light on it. The geometry is explained in
 * features/mushaf/leaf.ts: one rotated clip box, one child that rotates back. Only transforms and opacity change while a page turns; the
 * page itself is drawn once and cached as a texture.
 */
import { memo, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Defs, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import Animated, { useAnimatedStyle, type DerivedValue } from 'react-native-reanimated'
import { pageMetrics, pageRole, type BookBox, type PageMetrics } from '@/features/mushaf/leaf'
import type { Paper } from '@/features/mushaf/paper'
import { useMushaf } from '@/features/mushaf/store'
import { PageFace } from './page-face'
import { SheetArt } from './sheet-art'
import type { BookFrame } from './use-turn'

const none = { transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0rad' }] }
const still = { transform: [{ translateX: 0 }, { rotate: '0rad' }] }

/** Shadow on the page underneath, beside the fold it is being uncovered by. */
function Under({ frame, box, p, after }: { frame: DerivedValue<BookFrame>; box: BookBox; p: Paper; after: number }) {
  const { w, h, dt } = box
  const st = useAnimatedStyle(() => {
    const f = frame.get()
    if (!f.moving || f.lo !== after) return { opacity: 0, transform: [{ rotate: '0rad' }, { translateX: 0 }, { scaleX: 1 }] }
    const wd = f.curl * 1.15 + 14
    return { opacity: f.under, transform: [{ rotate: `${f.a}rad` }, { translateX: f.s - wd / 2 + 1.5 }, { scaleX: wd / 100 }] }
  })
  const c = (a: number) => `rgba(${p.shade},${a * p.shadeK})`
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: w / 2 - 50, top: h / 2 - dt / 2, width: 100, height: dt }, st]}>
      <LinearGradient colors={[c(0), c(0.1), c(0.3), c(0.62)]} locations={[0, 0.4, 0.74, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  )
}

/** Light and shade on the back of the paper where it bends. */
function Bend({ frame, box, p, leaf }: { frame: DerivedValue<BookFrame>; box: BookBox; p: Paper; /** front page of the leaf this is the back of; 0 = any */ leaf: number }) {
  const { w, h, dt } = box
  const st = useAnimatedStyle(() => {
    const f = frame.get()
    if (!f.moving || (leaf && f.lo !== leaf)) return { opacity: 0, transform: [{ rotate: '0rad' }, { translateX: 0 }, { scaleX: 1 }] }
    return { opacity: f.shade, transform: [{ rotate: `${-f.a}rad` }, { translateX: f.curl / 2 - f.s - 1.5 }, { scaleX: f.curl / 100 }] }
  })
  const c = (a: number) => `rgba(${p.shade},${a * p.shadeK})`
  const l = (a: number) => `rgba(255,250,235,${a * p.light})`
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: w / 2 - 50, top: h / 2 - dt / 2, width: 100, height: dt }, st]}>
      <LinearGradient colors={[c(0.5), c(0.2), l(1), l(0.5), c(0.14), c(0)]} locations={[0, 0.12, 0.34, 0.48, 0.74, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  )
}

/** Shadow the lifted paper throws past its free edge. Static drawing, stretched by a transform. */
function Cast({ frame, box, p, leaf, id }: { frame: DerivedValue<BookFrame>; box: BookBox; p: Paper; leaf: number; id: string }) {
  const { w, h } = box
  const st = useAnimatedStyle(() => {
    const f = frame.get()
    if (!f.moving || (leaf && f.lo !== leaf)) return { opacity: 0, transform: [{ translateX: 0 }, { scaleX: 1 }] }
    const wd = 14 + f.lift * w * 0.16
    return { opacity: f.cast, transform: [{ translateX: wd / 2 - 50 }, { scaleX: wd / 100 }] }
  })
  const e = Math.round(h * 0.05)
  const stops = [0.5, 0.2, 0].map((a, i) => <Stop key={i} offset={[0, 0.35, 1][i]} stopColor={`rgb(${p.shade})`} stopOpacity={a * p.shadeK} />)
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: w - 1, top: 0, width: 100, height: h }, st]}>
      <Svg width={100} height={h}>
        <Defs>
          <SvgLinear id={`l${id}`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={100} y2={0}>{stops}</SvgLinear>
          <RadialGradient id={`t${id}`} gradientUnits="userSpaceOnUse" cx={0} cy={0} fx={0} fy={0} r={1} gradientTransform={`matrix(100 0 0 ${e} 0 ${e})`}>{stops}</RadialGradient>
          <RadialGradient id={`u${id}`} gradientUnits="userSpaceOnUse" cx={0} cy={0} fx={0} fy={0} r={1} gradientTransform={`matrix(100 0 0 ${e} 0 ${h - e})`}>{stops}</RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={e} fill={`url(#t${id})`} />
        <Rect x={0} y={e} width={100} height={h - 2 * e} fill={`url(#l${id})`} />
        <Rect x={0} y={h - e} width={100} height={e} fill={`url(#u${id})`} />
      </Svg>
    </Animated.View>
  )
}

/** Ends on the frame, so it never hides a word. */
function Ribbon({ page, box, m }: { page: number; box: BookBox; m: PageMetrics }) {
  const on = useMushaf((s) => s.ribbon === page)
  if (!on) return null
  const w = Math.max(13, box.w * 0.034)
  const h = m.fy + m.b + 3
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: box.w * 0.13, top: 0 }}>
      <Svg width={w} height={h}>
        <Defs>
          <SvgLinear id={`rb${page}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset={0} stopColor="#7d1f26" />
            <Stop offset={0.35} stopColor="#b23a41" />
            <Stop offset={0.7} stopColor="#96282f" />
            <Stop offset={1} stopColor="#741a21" />
          </SvgLinear>
        </Defs>
        <Path d={`M0 0H${w}V${h}L${w / 2} ${h - 9}L0 ${h}Z`} fill={`url(#rb${page})`} />
      </Svg>
    </View>
  )
}

/** The page drawn once: cached as a texture on both platforms, so a turn only moves two bitmaps. */
const Print = memo(function Print({ children, w, h }: { children: ReactNode; w: number; h: number }) {
  return (
    <View collapsable={false} renderToHardwareTextureAndroid shouldRasterizeIOS style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
      {children}
    </View>
  )
})

/** A mounted page of the book. `slot` is stable, so its views are reused when another page takes its place. */
export const PageLeaf = memo(function PageLeaf({ page, slot, box, p, frame }: { page: number; slot: number; box: BookBox; p: Paper; frame: DerivedValue<BookFrame> }) {
  const { w, h, d, dt, spread } = box
  const odd = spread && page % 2 === 1
  const opening = page <= 2
  const m = pageMetrics(box, opening ? 1 : 3)

  const outer = useAnimatedStyle(() => {
    const f = frame.get()
    const role = pageRole(page, f.lo, f.moving, spread)
    if (f.fade >= 0) {
      // reduced motion: the leaf's front fades away, or its back fades in
      if (page === f.lo) return { opacity: 1 - f.fade, ...none }
      if (odd && page === f.lo + 1) return { opacity: f.fade, transform: [{ translateX: w }, { translateY: 0 }, { rotate: '0rad' }] }
    }
    if (role === 'hidden') return { opacity: 0, ...none }
    if (role === 'flat') return { opacity: 1, transform: [{ translateX: odd ? w : 0 }, { translateY: 0 }, { rotate: '0rad' }] }
    return { opacity: 1, transform: [{ translateX: f.nx * f.k }, { translateY: f.ny * f.k }, { rotate: `${f.a}rad` }] }
  })
  const inner = useAnimatedStyle(() => {
    const f = frame.get()
    const role = pageRole(page, f.lo, f.moving, spread)
    if (role === 'fold') return { transform: [{ translateX: -f.k }, { rotate: `${-f.a}rad` }] }
    if (role === 'flap') return { transform: [{ translateX: f.fk }, { rotate: `${f.a}rad` }] }
    return still
  })

  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (w - d) / 2, top: (h - dt) / 2, width: d, height: dt, overflow: 'hidden', zIndex: odd ? 1000 + page : 700 - page }, outer]}>
      <Animated.View style={[{ position: 'absolute', left: (d - w) / 2, top: (dt - h) / 2, width: w, height: h }, inner]}>
        {odd ? <Cast frame={frame} box={box} p={p} leaf={page - 1} id={`c${slot}`} /> : null}
        <View style={{ width: w, height: h, overflow: 'hidden', backgroundColor: p.paper }}>
          <Print w={w} h={h}>
            <SheetArt m={m} p={p} spine={odd ? 'left' : 'right'} id={`s${slot}`} />
            <PageFace page={page} m={m} p={p} />
            <Ribbon page={page} box={box} m={m} />
          </Print>
          {odd ? <Bend frame={frame} box={box} p={p} leaf={page - 1} /> : <Under frame={frame} box={box} p={p} after={page - (spread ? 2 : 1)} />}
        </View>
      </Animated.View>
    </Animated.View>
  )
})

/** The blank back of a turning single page (and of the very last leaf). */
export const BlankLeaf = memo(function BlankLeaf({ box, p, frame }: { box: BookBox; p: Paper; frame: DerivedValue<BookFrame> }) {
  const { w, h, d, dt, spread } = box
  const outer = useAnimatedStyle(() => {
    const f = frame.get()
    if (!f.moving || (spread && f.lo !== 604)) return { opacity: 0, ...none }
    // a single page has nowhere to land: it fades as it passes the spine
    return { opacity: spread ? 1 : Math.min(1, Math.max(0, (1 - f.progress) / 0.1)), transform: [{ translateX: f.nx * f.k }, { translateY: f.ny * f.k }, { rotate: `${f.a}rad` }] }
  })
  const inner = useAnimatedStyle(() => {
    const f = frame.get()
    return f.moving ? { transform: [{ translateX: f.fk }, { rotate: `${f.a}rad` }] } : still
  })
  const m = pageMetrics(box, 3)
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (w - d) / 2, top: (h - dt) / 2, width: d, height: dt, overflow: 'hidden', zIndex: 3000 }, outer]}>
      <Animated.View style={[{ position: 'absolute', left: (d - w) / 2, top: (dt - h) / 2, width: w, height: h }, inner]}>
        <Cast frame={frame} box={box} p={p} leaf={0} id="cb" />
        <View style={{ width: w, height: h, overflow: 'hidden', backgroundColor: p.paper }}>
          <Print w={w} h={h}>
            <SheetArt m={m} p={p} spine="left" id="blank" blank />
          </Print>
          <Bend frame={frame} box={box} p={p} leaf={0} />
        </View>
      </Animated.View>
    </Animated.View>
  )
})
