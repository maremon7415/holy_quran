import { memo, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, ZoomIn } from 'react-native-reanimated'
import type { AsmaName } from '@shared/data/content/types'
import { GirihPattern, Glyph, PressableScale, Txt } from '@/components/ui'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { radius, space, spring, stagger } from '@/theme/tokens'
import { DisplayArabic } from '../more/kit'

const FLIP = { damping: 26, stiffness: 220, mass: 1 } as const

/**
 * The website's 3D flip card: front = number + gold Arabic + transliteration, back = meaning + "Details".
 * Pure UI-thread (rotateY spring with perspective); backfaces are hidden so the two faces swap at 90 degrees.
 */
export const FlipCard = memo(function FlipCard({ a, i, w, h, lang, num, tr }: { a: AsmaName; i: number; w: number; h: number; lang: string; num: string; tr: { details: string; meaning: string } }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const [flipped, setFlipped] = useState(false)
  const r = useSharedValue(0)
  const front = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${r.value * 180}deg` }], opacity: r.value < 0.5 ? 1 : 0 }))
  const back = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${r.value * 180 - 180}deg` }], opacity: r.value >= 0.5 ? 1 : 0 }))
  const flip = () => {
    haptic.select()
    const next = !flipped
    setFlipped(next)
    r.value = reduced ? (next ? 1 : 0) : withSpring(next ? 1 : 0, FLIP)
  }
  const face = { position: 'absolute', width: w, height: h, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous', backfaceVisibility: 'hidden', alignItems: 'center', overflow: 'hidden' } as const
  return (
    <Animated.View entering={ZoomIn.springify().damping(spring.bouncy.damping).stiffness(spring.bouncy.stiffness).delay(stagger(i % 9, 30))} style={{ width: w, height: h }}>
      <Animated.View style={[face, { backgroundColor: c.card, justifyContent: 'space-between', paddingVertical: space.sm + 2, paddingHorizontal: space.xs + 2 }, front]} pointerEvents={flipped ? 'none' : 'auto'}>
        <GirihPattern color={c.gold} opacity={0.08} size={70} />
        <PressableScale onPress={flip} haptics={false} scaleTo={0.95} accessibilityState={{ expanded: flipped }} accessibilityLabel={`${num}. ${a.tl}. ${lang === 'bn' ? a.bn : a.en}`} style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt variant="micro" weight="bold" tone="gold" style={{ fontVariant: ['tabular-nums'] }}>
            {num}
          </Txt>
          <DisplayArabic size={w > 120 ? 34 : 29} style={{ marginVertical: -10 }}>
            {a.ar}
          </DisplayArabic>
          <View style={{ alignItems: 'center' }}>
            <Txt variant="caption" weight="bold" numberOfLines={1} center>
              {lang === 'bn' ? a.tlBn : a.tl}
            </Txt>
            <Txt variant="micro" tone="muted" numberOfLines={2} center style={{ letterSpacing: 0 }}>
              {lang === 'bn' ? a.bn : a.en}
            </Txt>
          </View>
        </PressableScale>
      </Animated.View>
      <Animated.View style={[face, { backgroundColor: c.accent, justifyContent: 'center', gap: space.sm, paddingHorizontal: space.sm }, back]} pointerEvents={flipped ? 'auto' : 'none'}>
        <PressableScale onPress={flip} haptics={false} scaleTo={0.97} accessibilityLabel={tr.meaning} style={{ alignItems: 'center', gap: 2 }}>
          <Txt variant="callout" script="display" weight="bold" center numberOfLines={3}>
            {lang === 'bn' ? a.bn : lang === 'ar' && a.meaningAr ? a.meaningAr : a.en}
          </Txt>
          {lang === 'en' ? (
            <Txt variant="caption" tone="gold" script="bn" center numberOfLines={1}>
              {a.bn}
            </Txt>
          ) : null}
        </PressableScale>
        <PressableScale haptics="tap" scaleTo={0.93} onPress={() => router.push({ pathname: '/names/[slug]', params: { slug: a.slug } })} accessibilityLabel={`${tr.details}: ${a.tl}`} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.md, height: 30, borderRadius: radius.pill, backgroundColor: c.primary }}>
          <Txt variant="micro" weight="bold" color={c.primaryForeground} style={{ letterSpacing: 0 }}>
            {tr.details}
          </Txt>
          <Glyph name="chevron.right" size={9} color={c.primaryForeground} weight="bold" />
        </PressableScale>
      </Animated.View>
    </Animated.View>
  )
})
