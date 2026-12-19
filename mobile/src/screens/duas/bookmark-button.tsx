import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated'
import { useEffect, useRef } from 'react'
import { Glyph, PressableScale } from '@/components/ui'
import { haptic } from '@/lib/haptics'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { spring } from '@/theme/tokens'

/** Bookmark toggle with a bouncy pop when it becomes saved. */
export function BookmarkButton({ saved, onToggle, size = 20, bare }: { saved: boolean; onToggle: () => void; size?: number; bare?: boolean }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const s = useSharedValue(1)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (saved) s.value = withSequence(withSpring(1.35, spring.bouncy), withSpring(1, spring.bouncy))
  }, [saved, s])
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
  return (
    <PressableScale
      haptics={false}
      hitSlop={10}
      scaleTo={0.88}
      accessibilityRole="button"
      accessibilityState={{ selected: saved }}
      accessibilityLabel={saved ? t({ en: 'Remove bookmark', bn: 'বুকমার্ক সরান', ar: 'إزالة الإشارة' }) : t({ en: 'Bookmark', bn: 'বুকমার্ক', ar: 'إشارة مرجعية' })}
      onPress={() => {
        if (saved) haptic.tap()
        else haptic.firm()
        onToggle()
      }}
      style={bare ? undefined : { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: saved ? c.goldSoft : c.secondary }}>
      <Animated.View style={a}>
        <Glyph name={saved ? 'bookmark.fill' : 'bookmark'} size={size} color={saved ? c.gold : c.mutedForeground} weight="semibold" />
      </Animated.View>
    </PressableScale>
  )
}
