/* eslint-disable react-hooks/immutability -- Reanimated shared values are written from handlers by design */
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { announceCount } from '@/lib/a11y'
import { haptic } from '@/lib/haptics'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'

const ACircle = Animated.createAnimatedComponent(Circle)
const R = 26
const C = 2 * Math.PI * R

/**
 * Tap-to-count for duas recited a set number of times. UI-thread ring that springs to its fraction, a ripple that
 * leaves the ring on every tap, a number that pops, firm tick per tap and success + bouncy pop on completion.
 */
export function RepeatCounter({ target }: { target: number }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const reduced = useReducedMotion()
  const [count, setCount] = useState(0)
  const done = count >= target
  const frac = useSharedValue(0)
  const pop = useSharedValue(1)
  const ripple = useSharedValue(1)
  const numPop = useSharedValue(1)
  useEffect(() => {
    frac.value = withSpring(Math.min(1, count / target), spring.soft)
    if (done) pop.value = withSequence(withSpring(1.12, spring.bouncy), withSpring(1, spring.bouncy))
  }, [count, target, done, frac, pop])
  const arc = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - frac.value) }))
  const a = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))
  const rip = useAnimatedStyle(() => ({ opacity: (1 - ripple.value) * 0.5, transform: [{ scale: 0.9 + ripple.value * 0.45 }] }))
  const num = useAnimatedStyle(() => ({ transform: [{ scale: numPop.value }] }))
  const tap = () => {
    if (done) {
      setCount(0)
      haptic.tap()
      return
    }
    const next = count + 1
    setCount(next)
    announceCount(`${n(next)} / ${n(target)}`)
    if (next >= target) haptic.success()
    else haptic.firm()
    if (!reduced) {
      ripple.value = 0
      ripple.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })
      numPop.value = withSequence(withSpring(1.22, spring.snappy), withSpring(1, spring.soft))
    }
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.lg, borderRadius: radius.xl, backgroundColor: done ? c.accent : c.card, borderWidth: 1, borderColor: done ? c.primary : c.border, borderCurve: 'continuous' }}>
      <Animated.View style={a}>
        <PressableScale
          haptics={false}
          scaleTo={0.9}
          accessibilityLabel={t({ en: `Count: ${count} of ${target}. Tap to count`, bn: `গণনা: ${n(count)}/${n(target)}। গুনতে চাপুন`, ar: `العدّ ${count} من ${target}` })}
          onPress={tap}
          style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 70, height: 70, borderRadius: 35, borderWidth: 2, borderColor: c.gold }, rip]} />
          <Svg width={70} height={70} viewBox="0 0 70 70" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={35} cy={35} r={R} stroke={c.muted} strokeWidth={6} fill="none" />
            <ACircle cx={35} cy={35} r={R} stroke={done ? c.primary : c.gold} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} animatedProps={arc} />
          </Svg>
          <Animated.View style={num}>
            {done ? (
              <Glyph name="check" size={22} color={c.primary} weight="bold" />
            ) : (
              <Txt variant="subheading" weight="heavy" style={{ fontVariant: ['tabular-nums'] }}>
                {n(count)}
              </Txt>
            )}
          </Animated.View>
        </PressableScale>
      </Animated.View>
      <View style={{ flex: 1 }}>
        <Txt variant="callout" weight="bold">
          {done ? t({ en: 'Completed', bn: 'সম্পন্ন', ar: 'تمّ' }) : t({ en: `Repeat ${target} times`, bn: `${n(target)} বার পড়ুন`, ar: `كرّر ${target} مرات` })}
        </Txt>
        <Txt variant="caption" tone="muted">
          {done ? t({ en: 'Tap to start again', bn: 'আবার শুরু করতে চাপুন', ar: 'اضغط للبدء من جديد' }) : t({ en: `${count} of ${target} · tap the circle after each recitation`, bn: `${n(count)}/${n(target)} · প্রতিবার পড়ার পর বৃত্তে চাপুন`, ar: `${count} من ${target}` })}
        </Txt>
      </View>
    </View>
  )
}
