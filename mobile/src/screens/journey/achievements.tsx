import { memo, useEffect, useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { useHifz } from '@shared/lib/stores/hifz'
import type { Achievement } from '@shared/lib/hifz/achievements'
import { Card, Icon, PressableScale, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'

const W = 112

const Badge = memo(function Badge({ a, fresh, selected, onPress, delay }: { a: Achievement; fresh: boolean; selected: boolean; onPress: () => void; delay: number }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const reduced = useReducedMotion()
  const done = a.value >= a.target
  const pop = useSharedValue(fresh ? 0 : 1)
  const ring = useSharedValue(0)
  useEffect(() => {
    if (!fresh) return
    haptic.success()
    if (reduced) {
      pop.value = 1
      return
    }
    pop.value = withDelay(delay, withSpring(1, spring.bouncy))
    ring.value = withDelay(delay, withSequence(withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 0 })))
  }, [fresh, pop, ring, reduced, delay])
  const medal = useAnimatedStyle(() => ({ transform: [{ scale: 0.4 + pop.value * 0.6 }], opacity: Math.min(1, pop.value * 1.4) }))
  const wave = useAnimatedStyle(() => ({ opacity: (1 - ring.value) * 0.6 * (ring.value > 0 ? 1 : 0), transform: [{ scale: 1 + ring.value * 0.9 }] }))
  const label = t({ en: a.en, bn: a.bn, ar: a.ar })
  return (
    <PressableScale onPress={onPress} haptics="select" accessibilityLabel={`${label}. ${done ? t({ en: 'Unlocked', bn: 'অর্জিত', ar: 'مفتوح' }) : `${n(a.value)} / ${n(a.target)}`}`} accessibilityState={{ selected }} style={{ width: W }}>
      <Card variant={done ? 'gold' : 'plain'} pad={space.md} style={{ alignItems: 'center', borderWidth: selected ? 2 : done ? 1 : 1, borderColor: selected ? c.primary : done ? c.gold : c.border }}>
        <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute', width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: c.gold }, wave]} />
          <Animated.View style={[{ width: 60, height: 60, borderRadius: 30, backgroundColor: done ? c.card : c.muted, alignItems: 'center', justifyContent: 'center' }, medal]}>
            <View style={{ opacity: done ? 1 : 0.35 }}>
              <Icon name={a.icon as IconName} size={36} />
            </View>
          </Animated.View>
        </View>
        <Txt variant="caption" weight="bold" center numberOfLines={2} style={{ marginTop: space.sm, minHeight: 36 }}>
          {label}
        </Txt>
        {done ? (
          <Txt variant="micro" weight="bold" tone="gold">
            {t({ en: 'UNLOCKED', bn: 'অর্জিত', ar: 'مفتوح' })}
          </Txt>
        ) : (
          <View style={{ width: '100%', gap: 2 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: c.border, overflow: 'hidden' }}>
              <View style={{ height: 4, width: `${(a.value / a.target) * 100}%`, backgroundColor: c.primary, opacity: 0.7 }} />
            </View>
            <Txt variant="micro" tone="muted" center style={{ fontVariant: ['tabular-nums'], letterSpacing: 0 }}>
              {n(a.value)}/{n(a.target)}
            </Txt>
          </View>
        )}
      </Card>
    </PressableScale>
  )
})

/** Badge shelf. A badge unlocked since the last visit pops in with a ring pulse + success haptic, then is recorded in the shared hifz `milestones` (synced with the web). */
export function Achievements({ badges }: { badges: Achievement[] }) {
  const { t, n } = useI18n()
  const { c } = useTheme()
  const milestones = useHifz((s) => s.milestones)
  const addMilestone = useHifz((s) => s.addMilestone)
  const [selected, setSelected] = useState<string | null>(null)
  const [fresh, setFresh] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    const pending = badges.filter((b) => b.value >= b.target && !milestones.includes(`ach-${b.id}`))
    if (!pending.length) return
    // first ever visit with a backlog: record silently instead of firing a dozen celebrations
    const celebrate = milestones.some((m) => m.startsWith('ach-')) || pending.length <= 2
    if (celebrate) setFresh((f) => new Set([...f, ...pending.map((p) => p.id)]))
    const id = setTimeout(() => pending.forEach((p) => addMilestone(`ach-${p.id}`)), 2500)
    return () => clearTimeout(id)
  }, [badges, milestones, addMilestone])

  const unlocked = useMemo(() => badges.filter((b) => b.value >= b.target).length, [badges])
  const sel = badges.find((b) => b.id === selected)
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, gap: space.md, paddingVertical: space.xs }}>
        {badges.map((b, i) => (
          <Badge key={b.id} a={b} fresh={fresh.has(b.id)} delay={i * 80} selected={selected === b.id} onPress={() => setSelected(selected === b.id ? null : b.id)} />
        ))}
      </ScrollView>
      <Animated.View key={selected ?? 'sum'} entering={FadeIn.duration(180)} style={{ marginHorizontal: gutter, marginTop: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.secondary, borderCurve: 'continuous' }}>
        <Txt variant="callout" tone="muted">
          {sel ? t({ en: sel.descEn, bn: sel.descBn, ar: sel.descAr }) : t({ en: `${unlocked} of ${badges.length} badges unlocked. Tap one for details.`, bn: `${n(badges.length)}টির মধ্যে ${n(unlocked)}টি ব্যাজ অর্জিত। বিস্তারিত দেখতে ট্যাপ করুন।`, ar: `${n(unlocked)} من ${n(badges.length)} شارة مفتوحة. اضغط للتفاصيل.` })}
        </Txt>
      </Animated.View>
    </View>
  )
}
