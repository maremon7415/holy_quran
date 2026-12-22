import { memo, useEffect, useId } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import { archPath, CRESCENT, LEAF, SCENES, SKYLINE, WIN } from '@shared/lib/worship/scene'
import type { Prayer } from '@shared/lib/worship/codec'
import { useTheme } from '@/theme/theme'
import { ease, spring } from '@/theme/tokens'

export type WindowLook = 'open' | 'coming' | 'rest' | 'o' | 'j' | 'l' | 'm' | 'q'

/** the light in a lit window, and the quiet line around an unlit one */
export function useArt() {
  const { c } = useTheme()
  return { lit: c.dark ? '#e2b45c' : '#dfa63f', ink: '#4a2f08', line: c.dark ? 'rgba(255,255,255,0.17)' : 'rgba(30,40,34,0.17)', wall: c.secondary }
}

const OUTER = archPath(WIN.w, WIN.h, 0.75)
const INNER = archPath(WIN.w, WIN.h, 4.5)
const BOX = `-2 -2 ${WIN.w + 4} ${WIN.h + 4}`
const RATIO = (WIN.h + 4) / (WIN.w + 4)
const ACircle = Animated.createAnimatedComponent(Circle)

/** One arched window. The sky behind it fades in, and its sun moves into place, when the prayer is marked. */
export const ArchWindow = memo(function ArchWindow({ prayer, look, now, width }: { prayer: Prayer; look: WindowLook; now?: boolean; width: number }) {
  const { c } = useTheme()
  const art = useArt()
  const id = useId().replace(/[^\w-]/g, '')
  const reduced = useReducedMotion()
  const s = SCENES[prayer]
  const b = s.body
  const lit = look === 'o' || look === 'j' || look === 'l'
  const light = useSharedValue(lit ? 1 : 0)
  const rise = useSharedValue(lit ? 1 : 0)
  useEffect(() => {
    light.value = withTiming(lit ? 1 : 0, { duration: lit ? 620 : 220, easing: ease })
    rise.value = reduced ? (lit ? 1 : 0) : withSpring(lit ? 1 : 0, spring.gentle)
  }, [lit, reduced, light, rise])
  const fade = useAnimatedStyle(() => ({ opacity: light.value * (look === 'l' ? 0.72 : 1) }))
  const from = prayer === 'maghrib' ? -14 : 16
  const sun = useAnimatedProps(() => ({ cy: b.y + (1 - rise.value) * from }))
  const height = width * RATIO
  const stroke = look === 'j' ? c.gold : look === 'm' || look === 'q' ? c.mutedForeground : now ? c.primary : art.line
  const dashed = look === 'm' || look === 'q'
  return (
    <View style={{ width, height }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height} viewBox={BOX}>
        <Defs><ClipPath id={`${id}c`}><Path d={INNER} /></ClipPath></Defs>
        <Path d={OUTER} fill={look === 'coming' ? 'transparent' : art.wall} stroke={stroke} strokeOpacity={dashed ? 0.6 : 1} strokeWidth={look === 'j' ? 2.2 : now && !lit ? 1.9 : 1.25} strokeDasharray={dashed ? '3.5 3' : undefined} />
        <G clipPath={`url(#${id}c)`}>
          {look === 'rest' ? (
            <G transform="translate(18 41)"><Path d={LEAF} fill="none" stroke={c.mutedForeground} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" /></G>
          ) : (
            <Path d={SKYLINE} fill={c.foreground} opacity={look === 'coming' ? 0.05 : 0.1} />
          )}
        </G>
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, fade]}>
        <Svg width={width} height={height} viewBox={BOX}>
          <Defs>
            <ClipPath id={`${id}d`}><Path d={INNER} /></ClipPath>
            <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.08" stopColor={s.sky[0]} />
              <Stop offset="0.52" stopColor={s.sky[1]} />
              <Stop offset="0.86" stopColor={s.sky[2]} />
            </LinearGradient>
            <RadialGradient id={`${id}g`}>
              <Stop offset="0" stopColor={b.glow} stopOpacity={0.75} />
              <Stop offset="1" stopColor={b.glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <G clipPath={`url(#${id}d)`}>
            <Rect x={-2} y={-2} width={WIN.w + 4} height={WIN.h + 4} fill={`url(#${id}s)`} />
            {s.stars?.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity={0.85} />)}
            <Circle cx={b.x} cy={b.y} r={26} fill={`url(#${id}g)`} />
            {b.kind === 'sun' ? <ACircle cx={b.x} r={b.r} fill={b.color} animatedProps={sun} /> : <G transform={`translate(${b.x} ${b.y}) scale(${b.r})`}><Path d={CRESCENT} fill={b.color} /></G>}
            <Path d={SKYLINE} fill={s.land} />
          </G>
          <Path d={INNER} fill="none" stroke={look === 'j' ? c.gold : 'rgba(0,0,0,0.18)'} strokeWidth={0.75} />
        </Svg>
      </Animated.View>
    </View>
  )
})

const MINI = archPath(24, 32, 1)
const FILL = [0, 0.26, 0.42, 0.57, 0.73, 1]
/** A whole day as one small arch, filled from the ground up by the prayers of that day. */
export const DayArch = memo(function DayArch({ prayed, excused, future, fasted, selected, height = 34 }: { prayed: number; excused?: boolean; future?: boolean; fasted?: boolean; selected?: boolean; height?: number }) {
  const { c } = useTheme()
  const art = useArt()
  const id = useId().replace(/[^\w-]/g, '')
  const h = FILL[prayed] * 32
  return (
    <Svg width={height * 0.75} height={height} viewBox="0 0 24 32">
      <Defs><ClipPath id={id}><Path d={MINI} /></ClipPath></Defs>
      <Path d={MINI} fill={art.wall} opacity={future ? 0.45 : 1} />
      <G clipPath={`url(#${id})`}>
        {h ? <Rect x={0} y={32 - h} width={24} height={h} fill={art.lit} /> : null}
        {excused ? <G transform="translate(5.4 11) scale(0.55)"><Path d={LEAF} fill="none" stroke={prayed > 2 ? art.ink : c.mutedForeground} strokeWidth={2.4} strokeLinecap="round" /></G> : null}
      </G>
      <Path d={MINI} fill="none" stroke={selected ? c.primary : prayed === 5 ? art.lit : art.line} strokeWidth={selected ? 2 : 1} opacity={future ? 0.6 : 1} />
      {fasted ? <G transform="translate(12 22) scale(0.62)"><Path d={CRESCENT} fill={prayed > 1 ? art.ink : c.gold} /></G> : null}
    </Svg>
  )
})

const STAR = 'M10 1L12.6 3.7L16.4 3.6L16.3 7.4L19 10L16.3 12.6L16.4 16.4L12.6 16.3L10 19L7.4 16.3L3.6 16.4L3.7 12.6L1 10L3.7 7.4L3.6 3.6L7.4 3.7Z'
/** eight-pointed star that lights when a voluntary prayer is ticked */
export function Star8({ on, size = 22 }: { on: boolean; size?: number }) {
  const { c } = useTheme()
  const art = useArt()
  return <Svg width={size} height={size} viewBox="0 0 20 20"><Path d={STAR} fill={on ? art.lit : 'none'} stroke={on ? art.lit : c.mutedForeground} strokeWidth={1.2} strokeLinejoin="round" /></Svg>
}
export function Leaf({ size = 18, color }: { size?: number; color: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={LEAF} fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /></Svg>
}
export function Crescent({ size = 18, color }: { size?: number; color: string }) {
  return <Svg width={size} height={size} viewBox="-8 -8 16 16"><Path d={CRESCENT} fill={color} /></Svg>
}
