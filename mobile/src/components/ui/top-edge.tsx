/**
 * The top edge of the screen: what sits behind the clock, and the colour of the clock itself.
 *
 * Screens with a native header get this from the system (`scrollEdgeEffects: { top: 'soft' }` in use-stack-options.ts):
 * one soft blur over the status bar and the bar together. Screens that hide the header draw to the physical top edge,
 * and there iOS 26 paints the same effect over the resting hero, because with no content inset the content is always
 * "under" the status bar: a flat dark band across the hero. `<TopEdge>` turns that off for its screen and draws the
 * app's own edge instead: nothing at rest, then a blur that fades in with the scroll and thins out downwards.
 */
import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform, StyleSheet, type ViewStyle } from 'react-native'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import { Stack, useIsFocused } from 'expo-router'
import Animated, { interpolate, Extrapolation, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/theme'
import { alpha } from './glass'

const ios = Platform.OS === 'ios'
/** a `presentation: 'modal'` screen is a page sheet on iPhone: it starts below the status bar */
const phoneSheet = ios && !(Platform as { isPad?: boolean }).isPad

/** how far the edge fades out below the status bar (or below `bar`) */
const TAIL = 16
/** the edge is fully there after this much scroll */
const FADE_IN = 36

/** Clock / battery colour while this screen is focused. 'page' follows the theme; 'hero' = white over a dark scene. */
export function ScreenStatusBar({ over }: { over: 'page' | 'hero' | 'sheet' }) {
  const { dark } = useTheme()
  const focused = useIsFocused()
  if (!focused) return null
  // behind an iPhone page sheet the system shows black around the card it pushed back
  const light = dark || over === 'hero' || (over === 'sheet' && phoneSheet)
  return <StatusBar style={light ? 'light' : 'dark'} animated />
}

/** Top inset for a screen shown with `presentation: 'modal'`: none inside an iOS sheet, the status bar elsewhere. */
export function useSheetTopInset() {
  const insets = useSafeAreaInsets()
  return ios ? 0 : insets.top
}

/**
 * Turns the iOS 26 scroll-edge effect off for the screen's scroll view. react-native-screens applies it once, to the
 * scroll view it finds when the option changes or the screen is attached; an outer stack attaching later, or a list
 * that remounts, puts the default back. So it is sent again shortly after focus and after `contentKey` changes, by
 * flipping the left edge (which a vertical list never shows).
 */
function HideSystemEdge({ contentKey }: { contentKey?: string }) {
  const focused = useIsFocused()
  const [flip, setFlip] = useState(false)
  useEffect(() => {
    if (!focused) return
    const id = setTimeout(() => setFlip((f) => !f), 350)
    return () => clearTimeout(id)
  }, [focused, contentKey])
  return <Stack.Screen options={{ scrollEdgeEffects: { top: 'hidden', left: flip ? 'hidden' : 'automatic' } }} />
}

function useReduceTransparency() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!ios) return
    AccessibilityInfo.isReduceTransparencyEnabled().then(setOn).catch(() => {})
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setOn)
    return () => sub.remove()
  }, [])
  return on
}

const ABlur = Animated.createAnimatedComponent(BlurView)
/** [share of the edge's height, blur intensity]: stacked from the top, so the blur gets weaker towards the content */
const BLUR = [
  [1, 7],
  [0.84, 12],
  [0.66, 18],
  [0.46, 24],
] as const

/** intensity, not opacity: UIVisualEffectView stops blurring as soon as it or a parent is translucent */
function BlurStep({ height, max, dark, shown }: { height: number; max: number; dark: boolean; shown: SharedValue<number> }) {
  const props = useAnimatedProps(() => ({ intensity: max * shown.value }))
  return <ABlur tint={dark ? 'systemThinMaterialDark' : 'systemThinMaterialLight'} intensity={0} animatedProps={props} style={{ position: 'absolute', top: 0, left: 0, right: 0, height }} />
}

/** `hold`: how much of the strength is left at the lower end of the bar, before the tail */
function Scrim({ color, strength, solid, hold, style }: { color: string; strength: number; solid: number; hold: number; style?: AnimatedStyle<ViewStyle> }) {
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient colors={[alpha(color, strength), alpha(color, strength * 0.86), alpha(color, strength * hold), alpha(color, 0)]} locations={[0, solid * 0.68, solid, 1]} style={StyleSheet.absoluteFill} />
    </Animated.View>
  )
}

export interface TopEdgeProps {
  /** the vertical scroll offset of the screen's list */
  scrollY: SharedValue<number>
  /** height of the dark hero the screen starts with, measured from the top of the screen (0 = none) */
  hero?: number
  /** height of a bar the screen draws itself right under the status bar, so both sit on one surface */
  bar?: number
  /** the status bar inset, when it isn't the window's (sheets) */
  inset?: number
  /** changes whenever the screen swaps its scroll view for a new one */
  contentKey?: string
  /** the screen is an iOS page sheet */
  sheet?: boolean
}

/** Render after the scroll view: the scroll view must stay the screen's first child for the system to find it. */
export function TopEdge({ scrollY, hero = 0, bar = 0, inset: insetProp, contentKey, sheet }: TopEdgeProps) {
  const { c, dark } = useTheme()
  const insets = useSafeAreaInsets()
  const inset = insetProp ?? insets.top
  const plain = useReduceTransparency()
  const base = inset + bar
  const height = base + TAIL

  // light themes: white clock over the dark hero, dark clock once the page itself is under it
  const [past, setPast] = useState(false)
  const flipAt = hero - inset / 2
  useAnimatedReaction(
    () => hero > 0 && scrollY.value > flipAt,
    (now, before) => {
      if (now !== before) scheduleOnRN(setPast, now)
    },
    [hero, flipAt],
  )
  const onHero = hero > 0 && !past

  const shown = useDerivedValue(() => interpolate(scrollY.value, [1, FADE_IN], [0, 1], Extrapolation.CLAMP))
  const page = useDerivedValue(() => (hero > 0 ? interpolate(scrollY.value, [flipAt - 20, flipAt + 12], [0, 1], Extrapolation.CLAMP) : 1), [hero, flipAt])
  // expo-blur never goes fully to zero, so the resting edge is taken out altogether
  const root = useAnimatedStyle(() => ({ opacity: shown.value > 0 ? 1 : 0 }))
  const heroScrim = useAnimatedStyle(() => ({ opacity: shown.value * (1 - page.value) }))
  const pageScrim = useAnimatedStyle(() => ({ opacity: shown.value * page.value }))
  const webBlur = useAnimatedStyle(() => ({ opacity: shown.value }))

  // no live blur on Android, and none with Reduce Transparency: the scrim alone carries the contrast
  // a bar holds a title, so nothing may read through it; the bare status bar can stay glassier
  const strength = plain ? 1 : bar > 0 || Platform.OS === 'android' ? 0.92 : 0.6
  const hold = bar > 0 ? 0.88 : 0.42
  return (
    <>
      {ios ? <HideSystemEdge contentKey={contentKey} /> : null}
      <ScreenStatusBar over={sheet ? 'sheet' : onHero ? 'hero' : 'page'} />
      {base > 0 ? (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height, zIndex: 5 }, root]}>
          {ios && !plain ? BLUR.map(([h, max]) => <BlurStep key={h} height={height * h} max={max} dark={dark || onHero} shown={shown} />) : null}
          {Platform.OS === 'web' ? <Animated.View style={[StyleSheet.absoluteFill, WEB_BLUR, webBlur]} /> : null}
          {hero > 0 ? <Scrim color={c.hero[0]} strength={strength} solid={base / height} hold={hold} style={heroScrim} /> : null}
          <Scrim color={c.background} strength={strength} solid={base / height} hold={hold} style={pageScrim} />
        </Animated.View>
      ) : null}
    </>
  )
}

const FADE = 'linear-gradient(to bottom, #000 40%, transparent)'
const WEB_BLUR = { backdropFilter: 'blur(14px) saturate(1.4)', WebkitBackdropFilter: 'blur(14px) saturate(1.4)', maskImage: FADE, WebkitMaskImage: FADE } as unknown as ViewStyle
