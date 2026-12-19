import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, useReducedMotion } from 'react-native-reanimated'
import { haptic } from '@/lib/haptics'
import { pressScale, spring } from '@/theme/tokens'

const APressable = Animated.createAnimatedComponent(Pressable)

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>
  /** how far it shrinks while held (default 0.97) */
  scaleTo?: number
  haptics?: 'tap' | 'select' | 'firm' | false
}

/**
 * Press feedback used by every tappable surface: shrinks under the finger on the UI thread,
 * springs back (interruptible), one light haptic on press. Reduced motion → opacity only.
 */
export function PressableScale({ style, scaleTo = pressScale, haptics = 'tap', onPressIn, onPressOut, onPress, disabled, ...rest }: PressableScaleProps) {
  const reduced = useReducedMotion()
  const p = useSharedValue(0)
  const a = useAnimatedStyle(() => ({
    transform: reduced ? [] : [{ scale: 1 - (1 - scaleTo) * p.value }],
    opacity: reduced ? 1 - p.value * 0.25 : 1,
  }))
  return (
    <APressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        p.value = withSpring(1, spring.snappy)
        onPressIn?.(e)
      }}
      onPressOut={(e) => {
        p.value = withSpring(0, spring.soft)
        onPressOut?.(e)
      }}
      onPress={(e) => {
        if (haptics) haptic[haptics]()
        onPress?.(e)
      }}
      style={[style, a, disabled && { opacity: 0.45 }]}
    />
  )
}
