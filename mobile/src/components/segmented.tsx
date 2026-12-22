import { useEffect, useState } from 'react'
import { View, type LayoutChangeEvent } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'
import { PressableScale } from './ui/pressable-scale'
import { Txt } from './ui/text'

/** Segmented control with a sliding thumb (UI-thread spring, interruptible). */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const { c, shadow } = useTheme()
  const [w, setW] = useState(0)
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  const x = useSharedValue(0)
  const seg = w / options.length
  useEffect(() => {
    x.value = withSpring(idx * seg, spring.snappy)
  }, [idx, seg, x])
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
  return (
    <View accessibilityRole="tablist" onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width - 8)} style={{ flexDirection: 'row', backgroundColor: c.secondary, borderRadius: radius.lg + 2, padding: 4, borderWidth: 1, borderColor: c.border }}>
      {w > 0 ? <Animated.View style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, width: seg, borderRadius: radius.lg - 2, backgroundColor: c.card }, shadow(1), thumb]} /> : null}
      {options.map((o) => (
        <PressableScale key={o.value} haptics="select" scaleTo={0.96} hitSlop={{ top: 5, bottom: 5 }} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }} onPress={() => onChange(o.value)} style={{ flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm, paddingVertical: space.xxs }}>
          <Txt variant="caption" weight={o.value === value ? 'bold' : 'semi'} tone={o.value === value ? 'fg' : 'muted'} center>
            {o.label}
          </Txt>
        </PressableScale>
      ))}
    </View>
  )
}
