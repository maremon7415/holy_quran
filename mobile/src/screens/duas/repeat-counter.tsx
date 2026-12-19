import { useEffect, useState } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'
import { PressableScale, Txt } from '@/components/ui'
import { haptic } from '@/lib/haptics'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'

/** Tap-to-count for duas that are recited a set number of times. Firm tick per tap, success + pop on completion. */
export function RepeatCounter({ target }: { target: number }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const [count, setCount] = useState(0)
  const pop = useSharedValue(1)
  const done = count >= target
  const a = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))
  useEffect(() => {
    if (done) pop.value = withSequence(withSpring(1.12, spring.bouncy), withSpring(1, spring.bouncy))
  }, [done, pop])
  const R = 26
  const C = 2 * Math.PI * R
  const frac = Math.min(1, count / target)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.lg, borderRadius: radius.xl, backgroundColor: done ? c.accent : c.card, borderWidth: 1, borderColor: done ? c.primary : c.border, borderCurve: 'continuous' }}>
      <Animated.View style={a}>
        <PressableScale
          haptics={false}
          scaleTo={0.9}
          accessibilityLabel={t({ en: `Count: ${count} of ${target}. Tap to count`, bn: `গণনা: ${n(count)}/${n(target)}। গুনতে চাপুন`, ar: `العدّ ${count} من ${target}` })}
          onPress={() => {
            if (done) {
              setCount(0)
              haptic.tap()
              return
            }
            const next = count + 1
            setCount(next)
            next >= target ? haptic.success() : haptic.firm()
          }}
          style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={70} height={70} viewBox="0 0 70 70" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={35} cy={35} r={R} stroke={c.muted} strokeWidth={6} fill="none" />
            <Circle cx={35} cy={35} r={R} stroke={done ? c.primary : c.gold} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${C * frac} ${C}`} />
          </Svg>
          <Txt variant="subheading" weight="heavy" style={{ fontVariant: ['tabular-nums'] }}>
            {n(count)}
          </Txt>
        </PressableScale>
      </Animated.View>
      <View style={{ flex: 1 }}>
        <Txt variant="callout" weight="bold">
          {done ? t({ en: 'Completed', bn: 'সম্পন্ন', ar: 'تمّ' }) : t({ en: `Repeat ${target} times`, bn: `${n(target)} বার পড়ুন`, ar: `كرّر ${target} مرات` })}
        </Txt>
        <Txt variant="caption" tone="muted">
          {done ? t({ en: 'Tap to start again', bn: 'আবার শুরু করতে চাপুন', ar: 'اضغط للبدء من جديد' }) : t({ en: 'Tap the circle after each recitation', bn: 'প্রতিবার পড়ার পর বৃত্তে চাপুন', ar: 'اضغط الدائرة بعد كل قراءة' })}
        </Txt>
      </View>
    </View>
  )
}
