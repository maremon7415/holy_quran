import { useEffect } from 'react'
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'

/**
 * Multiple-choice answer row shared by the quizzes: the fill cross-fades to green (right) or red (wrong, with a
 * horizontal shake), a check springs in on the right answer, the other options dim. All on the UI thread.
 */
export function QuizOption({ label, sub, state, disabled, onPress, lang }: { label: string; sub?: string; state: 'idle' | 'right' | 'wrong' | 'dim'; disabled: boolean; onPress: () => void; lang: string }) {
  const { c } = useTheme()
  const mix = useSharedValue(0)
  const shake = useSharedValue(0)
  const check = useSharedValue(0)
  useEffect(() => {
    if (state === 'right') {
      mix.value = withTiming(1, { duration: 220 })
      check.value = withSpring(1, spring.bouncy)
    } else if (state === 'wrong') {
      mix.value = withTiming(-1, { duration: 200 })
      shake.value = withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 80 }), withTiming(-5, { duration: 70 }), withTiming(0, { duration: 60 }))
    }
  }, [state, mix, shake, check])
  const box = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
    opacity: state === 'dim' ? 0.5 : 1,
    backgroundColor: mix.value >= 0 ? interpolateColor(mix.value, [0, 1], [c.card, c.primary]) : interpolateColor(-mix.value, [0, 1], [c.card, c.destructive]),
    borderColor: mix.value >= 0 ? interpolateColor(mix.value, [0, 1], [c.border, c.primary]) : interpolateColor(-mix.value, [0, 1], [c.border, c.destructive]),
  }))
  const chk = useAnimatedStyle(() => ({ opacity: check.value, transform: [{ scale: check.value }] }))
  const fg = state === 'right' || state === 'wrong' ? '#ffffff' : c.foreground
  return (
    <PressableScale haptics={false} scaleTo={0.98} disabled={disabled} onPress={onPress} accessibilityLabel={label} accessibilityState={{ selected: state === 'right' || state === 'wrong' }} style={{ borderRadius: radius.xl, opacity: 1 }}>
      <Animated.View style={[{ minHeight: 54, borderRadius: radius.xl, borderWidth: 1, paddingHorizontal: space.lg, paddingVertical: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.md, borderCurve: 'continuous' }, box]}>
        <Txt variant="callout" weight="bold" color={fg} style={{ flex: 1 }} script={lang === 'bn' ? 'bn' : lang === 'ar' ? 'ar' : 'en'}>
          {label}
        </Txt>
        {sub ? (
          <Txt variant="caption" color={fg} script={lang === 'bn' ? 'bn' : 'en'} style={{ opacity: 0.8 }}>
            {sub}
          </Txt>
        ) : null}
        {state === 'right' ? (
          <Animated.View style={chk}>
            <Glyph name="check" size={16} color="#ffffff" weight="bold" />
          </Animated.View>
        ) : null}
      </Animated.View>
    </PressableScale>
  )
}
