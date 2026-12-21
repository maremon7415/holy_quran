/** Everything the reader can tick, and the progress it adds up to. */
import { useEffect, useRef, type ReactNode } from 'react'
import { Alert, Platform, View } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'
import { progressOf } from '@shared/lib/guide/progress'
import { Glyph, IconButton, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, space, spring } from '@/theme/tokens'
import { AnimatedBar } from '../_shared/glass-controls'
import { Copy, Say, type L } from './copy'
import { useGuideTicks } from './store'

export const useTicked = (slug: string, id: string) => useGuideTicks((s) => !!s.ticks[slug]?.[id])

/** Toggle with a haptic that tells ticking from unticking. */
export function toggle(slug: string, id: string) {
  const on = !useGuideTicks.getState().ticks[slug]?.[id]
  if (on) haptic.firm()
  else haptic.select()
  useGuideTicks.getState().toggle(slug, id)
  return on
}

/** a short pop when it becomes ticked; none with Reduce Motion */
function usePop(on: boolean) {
  const reduced = useReducedMotion()
  const s = useSharedValue(1)
  const was = useRef(on)
  useEffect(() => {
    if (on && !was.current && !reduced) s.set(withSequence(withTiming(1.14, { duration: 90 }), withSpring(1, spring.snappy)))
    was.current = on
  }, [on, reduced, s])
  return useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
}

/** The number of a step; for steps that can be ticked it is the tick box itself. */
export function StepDot({ slug, id, n: num, title, check }: { slug: string; id: string; n: number; title: L; check?: boolean }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const on = useTicked(slug, id) && !!check
  const pop = usePop(on)
  const face = (
    <Animated.View style={[{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.primary : check ? c.background : c.accent, borderWidth: check ? 2 : 0, borderColor: c.primary }, pop]}>
      {on ? (
        <Glyph name="check" size={18} color={c.primaryForeground} weight="bold" />
      ) : (
        <Txt variant="callout" weight="bold" color={check ? c.primary : c.accentForeground} maxFontSizeMultiplier={1.2}>
          {n(num)}
        </Txt>
      )}
    </Animated.View>
  )
  if (!check) return <View accessible={false}>{face}</View>
  return (
    <PressableScale haptics={false} scaleTo={0.92} hitSlop={6} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${n(num)}. ${t(title)}`} onPress={() => toggle(slug, id)}>
      {face}
    </PressableScale>
  )
}

export function CheckRow({ slug, id, text, last }: { slug: string; id: string; text: L; last?: boolean }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const on = useTicked(slug, id)
  const pop = usePop(on)
  return (
    <PressableScale haptics={false} scaleTo={0.985} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t(text)} onPress={() => toggle(slug, id)} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md, minHeight: 48, paddingVertical: space.md, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.border }}>
      <Animated.View style={[{ width: 26, height: 26, borderRadius: 9, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: c.primary, backgroundColor: on ? c.primary : 'transparent' }, pop]}>{on ? <Glyph name="check" size={14} color={c.primaryForeground} weight="bold" /> : null}</Animated.View>
      <Copy v={text} d={-1} tone={on ? 'muted' : 'fg'} style={{ flex: 1, textDecorationLine: on ? 'line-through' : 'none' }} />
    </PressableScale>
  )
}

export function confirmClear(slug: string, t: (v: L) => string) {
  const title = t({ en: 'Clear every tick in this guide?', bn: 'এই গাইডের সব টিক মুছে ফেলবেন?', ar: 'هل تريد مسح كل العلامات في هذا الدليل؟' })
  const run = () => useGuideTicks.getState().clear(slug)
  if (Platform.OS === 'web') {
    if (window.confirm(title)) run()
    return
  }
  Alert.alert(title, undefined, [
    { text: t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }), style: 'cancel' },
    { text: t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' }), style: 'destructive', onPress: run },
  ])
}

/** Bar, count, the next thing to do, and a reset. */
export function Progress({ slug, items, onNext }: { slug: string; items: { id: string; label: L }[]; onNext: (id: string) => void }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const ticks = useGuideTicks((s) => s.ticks)
  const p = progressOf(ticks, slug, items.map((i) => i.id))
  const next = items.find((i) => i.id === p.next)
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
        <View style={{ flex: 1 }}>
          {p.done === 0 ? (
            <Txt variant="caption" tone="muted">
              {t({ en: 'Tap a number or a box to tick it off. It is saved on this device.', bn: 'নম্বর বা ঘরে চাপ দিয়ে টিক দিন। এই ডিভাইসেই সংরক্ষিত থাকে।', ar: 'اضغط على الرقم أو المربع لوضع علامة. يُحفظ على هذا الجهاز.' })}
            </Txt>
          ) : next ? (
            <PressableScale haptics="select" onPress={() => onNext(next.id)} accessibilityLabel={`${t({ en: 'Next', bn: 'এরপর', ar: 'التالي' })}: ${t(next.label)}`} hitSlop={6}>
              <Txt variant="caption" tone="muted">
                {t({ en: 'Next', bn: 'এরপর', ar: 'التالي' })}
              </Txt>
              <Say v={next.label} variant="callout" weight="bold" tone="primary" numberOfLines={2} />
            </PressableScale>
          ) : (
            <Txt variant="callout" weight="semi" accessibilityLiveRegion="polite">
              {t({ en: 'All done. May Allah accept it.', bn: 'সব সম্পন্ন। আল্লাহ কবুল করুন।', ar: 'اكتمل كل شيء. تقبّل الله.' })}
            </Txt>
          )}
        </View>
        <Txt variant="callout" weight="bold" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {n(p.done)}/{n(p.total)}
        </Txt>
        {p.done > 0 ? <IconButton icon="reset" size={36} label={t({ en: 'Clear all ticks', bn: 'সব টিক মুছুন', ar: 'مسح كل العلامات' })} onPress={() => confirmClear(slug, t)} /> : null}
      </View>
      <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: p.total, now: p.done }} accessibilityLabel={t({ en: 'Your progress', bn: 'আপনার অগ্রগতি', ar: 'تقدّمك' })}>
        <AnimatedBar value={p.total ? p.done / p.total : 0} color={c.primary} track={c.secondary} />
      </View>
    </View>
  )
}

/** Small ring around an icon: how far a checklist is. */
export function Ring({ value, size, children }: { value: number; size: number; children: ReactNode }) {
  const { c } = useTheme()
  const r = size / 2 - 2
  const len = 2 * Math.PI * r
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.border} strokeWidth={3} fill={c.card} />
        {value > 0 ? <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.primary} strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={`${len * value} ${len}`} /> : null}
      </Svg>
      {children}
    </View>
  )
}
