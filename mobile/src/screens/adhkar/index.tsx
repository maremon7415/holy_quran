/* eslint-disable react-hooks/immutability -- Reanimated shared values are written from effects by design */
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { View } from 'react-native'
import { Stack, useLocalSearchParams } from 'expo-router'
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring } from 'react-native-reanimated'
import { ADHKAR_SET_INFO, ADHKAR_SETS, adhkarFor, isAdhkarSet, type AdhkarSet, type Dhikr } from '@shared/data/content/adhkar'
import { Card, Glyph, IconButton, PressableScale, Txt } from '@/components/ui'
import { Segmented } from '../_shared/segmented'
import { ArabicText, Pill, enter } from '../more/kit'
import { AdhkarReminders } from './reminders'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'
import { useRememberAdhkar } from '@/features/adhkar/finished'
import { useAdhkar } from '@/features/adhkar/store'
import { countOf, dayKey, defaultSet, progressKey, setSummary } from '@/features/adhkar/progress'
import { announceCount } from '@/lib/a11y'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'

export function AdhkarScreen() {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const tabInset = useTabBarInset(80)
  useRememberAdhkar()
  const params = useLocalSearchParams<{ set?: string }>()
  // the set opened by a tapped reminder / deep link wins until the user picks another tab; with none, time of day decides
  const [choice, setChoice] = useState<{ param: string | undefined; set: AdhkarSet } | null>(null)
  const set: AdhkarSet = choice && choice.param === params.set ? choice.set : isAdhkarSet(params.set) ? params.set : defaultSet(new Date().getHours())
  const setSet = (s: AdhkarSet) => setChoice({ param: params.set, set: s })

  const clockDay = dayKey(useNow(60_000)) // re-evaluated every minute, so the counts reset at midnight even with the screen open
  const day = useAdhkar((s) => s.day)
  // a tap just after midnight rolls the store to the new day before the minute tick: follow whichever is later
  const today = day && day > clockDay ? day : clockDay
  const counts = useAdhkar((s) => s.counts)
  const state = useMemo(() => ({ day, counts }), [day, counts])
  const summary = useMemo(() => setSummary(state, today, set), [state, today, set])
  const items = useMemo(() => adhkarFor(set), [set])
  const info = ADHKAR_SET_INFO[set]

  // one success haptic when the last dhikr of a set is finished (not when the screen opens on a finished set)
  const wasComplete = useRef(summary.complete)
  useEffect(() => {
    if (summary.complete && !wasComplete.current) haptic.success()
    wasComplete.current = summary.complete
  }, [summary.complete, set])

  const title = t({ en: 'Adhkar', bn: 'যিকির', ar: 'الأذكار' })
  return (
    <Animated.ScrollView style={{ flex: 1, backgroundColor: c.background }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: tabInset, gap: space.md }} showsVerticalScrollIndicator={false}>
      <Stack.Screen options={{ title }} />
      <View style={{ paddingHorizontal: gutter, paddingTop: space.sm }}>
        <Segmented value={set} onChange={setSet} options={ADHKAR_SETS.map((s) => ({ value: s, label: t(ADHKAR_SET_INFO[s].title) }))} />
      </View>

      <Animated.View key={`sum-${set}`} entering={enter(0)} style={{ marginHorizontal: gutter }}>
        <Card variant={summary.complete ? 'gold' : 'plain'} pad={space.lg} style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Txt variant="subheading" weight="bold" accessibilityRole="header">
                {summary.complete ? t({ en: 'Completed for today', bn: 'আজকের জন্য সম্পন্ন', ar: 'اكتمل ورد اليوم' }) : t(info.title)}
              </Txt>
              <Txt variant="caption" tone="muted">
                {summary.complete ? t({ en: 'May Allah accept it from you.', bn: 'আল্লাহ আপনার পক্ষ থেকে কবুল করুন।', ar: 'تقبّل الله منك.' }) : t(info.when)}
              </Txt>
            </View>
            <Txt variant="callout" weight="bold" tone={summary.complete ? 'gold' : 'primary'} style={{ fontVariant: ['tabular-nums'] }} accessibilityLabel={t({ en: `${summary.done} of ${summary.total} done`, bn: `${n(summary.total)}টির মধ্যে ${n(summary.done)}টি সম্পন্ন`, ar: `${n(summary.done)} من ${n(summary.total)}` })}>
              {n(summary.done)}/{n(summary.total)}
            </Txt>
          </View>
          <Meter frac={summary.asked ? summary.said / summary.asked : 0} />
        </Card>
      </Animated.View>

      <View key={set} style={{ paddingHorizontal: gutter, gap: space.md }}>
        {items.map((d, i) => (
          <DhikrCard key={d.id} d={d} set={set} index={i} count={countOf(state, today, progressKey(set, d.id))} />
        ))}
      </View>

      <Txt variant="caption" tone="muted" style={{ marginHorizontal: gutter + 2 }}>
        {t({ en: 'From Hisn al-Muslim, with the source of each. Your counts start again every day.', bn: 'হিসনুল মুসলিম থেকে, প্রতিটির সূত্রসহ। আপনার গণনা প্রতিদিন নতুন করে শুরু হয়।', ar: 'من حصن المسلم مع مصدر كل ذكر. يبدأ العدّ من جديد كل يوم.' })}
      </Txt>

      <AdhkarReminders />
    </Animated.ScrollView>
  )
}

/** thin progress bar that eases to its value (transform only) */
function Meter({ frac }: { frac: number }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const w = useSharedValue(frac)
  useEffect(() => {
    w.value = reduced ? frac : withSpring(frac, spring.soft)
  }, [frac, reduced, w])
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, Math.min(1, w.value)) }] }))
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: c.secondary, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 6, backgroundColor: c.primary, transformOrigin: 'left' }, fill]} />
    </View>
  )
}

const DhikrCard = memo(function DhikrCard({ d, set, index, count }: { d: Dhikr; set: AdhkarSet; index: number; count: number }) {
  const { c } = useTheme()
  const { t, lang, n } = useI18n()
  const tap = useAdhkar((s) => s.tap)
  const undo = useAdhkar((s) => s.undo)
  const finish = useAdhkar((s) => s.finish)
  const reduced = useReducedMotion()
  const done = count >= d.count
  const frac = Math.min(1, count / d.count)

  const fill = useSharedValue(frac)
  const pop = useSharedValue(1)
  useEffect(() => {
    fill.value = reduced ? frac : withSpring(frac, spring.soft)
  }, [frac, reduced, fill])
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, fill.value) }] }))
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))

  const onTap = () => {
    const r = tap(set, d.id, d.count)
    if (r === 'full') return
    announceCount(r === 'complete' ? t({ en: 'Done', bn: 'সম্পন্ন', ar: 'تمّ' }) : `${n(count + 1)} / ${n(d.count)}`)
    if (r === 'complete') {
      haptic.success()
      if (!reduced) pop.value = withSequence(withSpring(1.04, spring.bouncy), withSpring(1, spring.soft))
    } else haptic.tap()
  }

  const translation = lang === 'bn' ? d.bn : lang === 'en' ? d.en : ''
  const label = done
    ? t({ en: 'Done', bn: 'সম্পন্ন', ar: 'تمّ' })
    : d.count === 1
      ? t({ en: 'Tap when read', bn: 'পড়া হলে ট্যাপ করুন', ar: 'اضغط بعد القراءة' })
      : `${n(count)} / ${n(d.count)}`
  return (
    <Animated.View entering={enter(index, 30)} style={{ opacity: done ? 0.82 : 1 }}>
      <Card pad={space.lg} style={{ gap: space.md, borderColor: done ? c.primary : c.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {d.count > 1 ? <Pill tone="gold" label={t({ en: `${d.count} times`, bn: `${n(d.count)} বার`, ar: `${d.count} مرات` })} /> : <Pill tone="muted" label={t({ en: 'Once', bn: 'একবার', ar: 'مرة' })} />}
          <View style={{ flex: 1 }} />
          {done ? (
            <Animated.View entering={FadeIn.duration(180)} accessibilityLabel={t({ en: 'Completed', bn: 'সম্পন্ন', ar: 'مكتمل' })} style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Glyph name="check" size={13} color={c.primaryForeground} weight="bold" />
            </Animated.View>
          ) : null}
        </View>

        <ArabicText size={d.ar.length > 220 ? 22 : 26} center={d.ar.length < 120}>
          {d.ar}
        </ArabicText>
        {d.tl && lang !== 'ar' ? (
          <Txt variant="caption" tone="muted" style={{ fontStyle: 'italic' }}>
            {d.tl}
          </Txt>
        ) : null}
        {translation ? <Txt variant="callout">{translation}</Txt> : null}
        <Txt variant="micro" weight="bold" tone="gold" style={{ letterSpacing: 0.2 }}>
          {d.ref}
        </Txt>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Animated.View style={[{ flex: 1 }, popStyle]}>
            <PressableScale
              haptics={false}
              scaleTo={0.98}
              onPress={onTap}
              accessibilityLabel={done ? t({ en: `${d.count} of ${d.count}, completed`, bn: `${n(d.count)}/${n(d.count)}, সম্পন্ন`, ar: `${d.count} من ${d.count}، مكتمل` }) : t({ en: `Count: ${count} of ${d.count}. Double tap to add one`, bn: `গণনা ${n(count)}/${n(d.count)}। এক যোগ করতে ডাবল ট্যাপ করুন`, ar: `العدّ ${count} من ${d.count}. اضغط لإضافة واحد` })}
              accessibilityState={{ disabled: done }}
              style={{ height: 52, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: c.secondary, borderWidth: 1, borderColor: done ? c.primary : c.border, alignItems: 'center', justifyContent: 'center' }}>
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: done ? c.primary : c.accent, transformOrigin: 'left' }, fillStyle]} />
              <Txt variant="subheading" weight="bold" color={done ? c.primaryForeground : c.foreground} style={{ fontVariant: ['tabular-nums'] }}>
                {label}
              </Txt>
            </PressableScale>
          </Animated.View>
          {count > 0 ? <IconButton icon="undo" size={44} label={t({ en: 'Undo one', bn: 'একটি পূর্বাবস্থায়', ar: 'تراجع' })} haptics="tap" onPress={() => undo(set, d.id)} /> : null}
          {!done && d.count > 1 ? <IconButton icon="check" size={44} label={t({ en: 'Mark as done', bn: 'সম্পন্ন করুন', ar: 'تم' })} haptics={false} onPress={() => { haptic.success(); finish(set, d.id, d.count) }} /> : null}
        </View>
      </Card>
    </Animated.View>
  )
})
