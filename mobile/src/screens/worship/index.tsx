import { useCallback, useState } from 'react'
import { Alert, Platform, StyleSheet, View } from 'react-native'
import { router, Stack } from 'expo-router'
import Animated, { FadeIn, useAnimatedRef } from 'react-native-reanimated'
import { HIJRI_MONTHS } from '@shared/lib/places/hijri'
import { useExcused, useWorship } from '@shared/lib/stores/worship'
import { hijriOn } from '@shared/lib/worship/fasts'
import { WORSHIP_HADITH } from '@shared/lib/worship/hadith'
import { useInsights, useOwed, useWeek, useWorshipDay } from '@shared/lib/worship/hooks'
import { EXTRAS, kindText, W } from '@shared/lib/worship/text'
import { Button, Card, Chip, LoadingView, PressableScale, Txt } from '@/components/ui'
import { useAdhkarDone, useRememberAdhkar } from '@/features/adhkar/finished'
import { useNow } from '@/hooks/use-now'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useMounted } from '../journey/use-mounted'
import { enter } from '../more/kit'
import { DayArch, Leaf, Star8 } from './art'
import { HadithLine, KeepHere, Part, useW } from './bits'
import { DayWindows, useDayLine, type Day } from './day'
import { LookBack } from './look-back'
import { Deeds, Fasting } from './practice'
import { Qada } from './qada'

/** Reanimated's web build can leave entering views absolutely positioned among siblings that do not animate */
const rise = (i: number) => (Platform.OS === 'web' ? undefined : enter(i))

export { WorshipTodayCard } from './today-card'

export function WorshipScreen() {
  const { c } = useTheme()
  const w = useW()
  const ready = useMounted()
  return ready ? <Loaded /> : (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ title: w.t(W.title) }} />
      <LoadingView />
    </View>
  )
}

function Loaded() {
  const { c } = useTheme()
  const w = useW()
  const tabInset = useTabBarInset(80)
  useRememberAdhkar()
  const now = useNow(20_000)
  const [picked, setPicked] = useState<string | null>(null)
  const d = useWorshipDay(now, picked, useAdhkarDone())
  const insights = useInsights(d.open, now)
  // the rest of the app shows the calculated date without a sighting offset; with one, two different dates would appear
  const h = hijriOn(d.date, d.shift)
  const hijri = d.shift ? '' : ` · ${w.n(h.d)} ${HIJRI_MONTHS[w.lang][h.m - 1]} ${w.n(h.y)}`
  const scroll = useAnimatedRef<Animated.ScrollView>()
  const openDate = d.open.date
  const pick = useCallback((x: string) => setPicked(x === openDate ? null : x), [openDate])

  return (
    <Animated.ScrollView ref={scroll} style={{ flex: 1, backgroundColor: c.background }} contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: tabInset }}>
      <Stack.Screen options={{ title: w.t(W.title) }} />
      <Animated.View entering={rise(0)} style={{ paddingHorizontal: gutter, paddingTop: space.sm }}>
        <Txt variant="callout" tone="muted">{w.date(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}{hijri}</Txt>
        <Txt variant="subheading" script="display" weight="semi" style={{ marginTop: space.xs }}>{w.t(kindText(insights.kind, w.n))}</Txt>
      </Animated.View>
      <Animated.View entering={rise(1)} style={{ marginTop: space.lg }}><Week d={d} onPick={pick} /></Animated.View>
      <Animated.View entering={rise(2)} style={{ marginTop: space.md }}><DayPanel d={d} /></Animated.View>
      {d.isOpen ? null : (
        <Animated.View entering={FadeIn.duration(180)} style={{ alignItems: 'center', marginTop: space.md }}>
          <Button size="sm" kind="secondary" label={w.t(W.backToday)} onPress={() => setPicked(null)} style={{ height: 42, paddingHorizontal: space.xl }} />
        </Animated.View>
      )}
      <Animated.View entering={rise(3)}><Deeds d={d} /></Animated.View>
      <Fasting d={d} />
      <Qada />
      <LookBack openDate={openDate} date={d.date} insights={insights} onSelect={(x) => { pick(x); scroll.current?.scrollTo({ y: 0, animated: true }) }} />
      <Private d={d} />
    </Animated.ScrollView>
  )
}

function Week({ d, onPick }: { d: Day; onPick: (x: string) => void }) {
  const w = useW()
  const week = useWeek(d.open.date, d.date)
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: gutter - space.xs }}>
      {week.map((x) => {
        const on = x.date === d.date
        return (
          <PressableScale key={x.date} haptics="select" scaleTo={0.92} onPress={() => onPick(x.date)} accessibilityState={{ selected: on }} accessibilityLabel={`${w.date(x.date, { weekday: 'long', day: 'numeric', month: 'long' })}. ${w.t(x.excused ? W.excused : W.prayedOf(x.prayed, w.n))}`} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: space.sm }}>
            <Txt variant="micro" weight={on ? 'bold' : 'medium'} tone={on ? 'fg' : 'muted'} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ letterSpacing: 0 }}>{x.date === d.open.date ? w.t(W.today) : w.date(x.date, { weekday: 'short' })}</Txt>
            <DayArch prayed={x.prayed} excused={x.excused} fasted={x.fasted} selected={on} height={38} />
            <Txt variant="caption" weight={on ? 'bold' : 'medium'} tone={on ? 'fg' : 'muted'} maxFontSizeMultiplier={1.15}>{w.n(+x.date.slice(8))}</Txt>
          </PressableScale>
        )
      })}
    </View>
  )
}

function DayPanel({ d }: { d: Day }) {
  const { c } = useTheme()
  const w = useW()
  const mark = useWorship((s) => s.mark)
  const untouched = useWorship((s) => Object.keys(s.days).length === 0)
  const setDay = useExcused((s) => s.setDay)
  const { witr } = useOwed()
  const line = useDayLine(d, untouched)
  const rule = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, marginTop: space.lg, paddingTop: space.md }
  return (
    <Card pad={space.lg} style={{ marginHorizontal: gutter - space.sm, borderRadius: radius.xxl, paddingTop: space.xl, paddingBottom: space.sm }}>
      <DayWindows d={d} witr={witr}>
        <Animated.View entering={Platform.OS === 'web' ? undefined : FadeIn.duration(180)}><Txt variant="callout" tone="muted" center style={{ marginTop: space.lg, paddingHorizontal: space.md }}>{line}</Txt></Animated.View>
      </DayWindows>
      {d.excused ? (
        <View style={[rule, { gap: space.lg, paddingHorizontal: space.xs }]}>
          <Txt variant="caption" tone="muted" style={{ lineHeight: 20 }}>{w.t(W.excusedAbout)}</Txt>
          <HadithLine h={WORSHIP_HADITH.excused} />
          <KeepHere />
        </View>
      ) : (
        <View style={[rule, { flexDirection: 'row' }]}>
          {EXTRAS.map((x) => {
            const on = d.value(x.field) === 'y'
            return (
              <PressableScale
                key={x.field} haptics={false} scaleTo={0.92} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={w.t(x.name)} accessibilityHint={w.t(x.hint)}
                onPress={() => { if (on) haptic.select(); else haptic.success(); mark(d.date, x.field, on ? null : 'y') }}
                style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: space.sm }}
              >
                <Star8 on={on} />
                <Txt variant="caption" weight={on ? 'bold' : 'medium'} tone={on ? 'fg' : 'muted'} numberOfLines={1} maxFontSizeMultiplier={1.2}>{w.t(x.name)}</Txt>
              </PressableScale>
            )
          })}
        </View>
      )}
      <PressableScale haptics="select" accessibilityState={{ selected: d.excused }} onPress={() => setDay(d.date, !d.excused)} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 46, paddingHorizontal: space.lg }}>
        <Leaf size={17} color={c.mutedForeground} />
        <Txt variant="callout" tone="muted">{w.t(d.excused ? W.excusedUnmark : W.excusedMark)}</Txt>
      </PressableScale>
      {d.located ? null : (
        <View style={{ alignItems: 'center', gap: space.xs, paddingBottom: space.md }}>
          <Txt variant="caption" tone="muted" center>{w.t(W.noPlace)}</Txt>
          <Button size="sm" kind="ghost" label={w.t(W.setCity)} onPress={() => router.push('/prayer' as never)} />
        </View>
      )}
    </Card>
  )
}

function Private({ d }: { d: Day }) {
  const w = useW()
  const setPref = useWorship((s) => s.setPref)
  const ask = () => {
    const clear = () => {
      useWorship.getState().reset()
      useExcused.getState().reset()
      haptic.warn()
    }
    // react-native-web has no Alert
    if (Platform.OS === 'web') return void (globalThis.confirm?.(`${w.t(W.clearAsk)}\n\n${w.t(W.clearBody)}`) && clear())
    Alert.alert(w.t(W.clearAsk), w.t(W.clearBody), [
      { text: w.t(W.cancel), style: 'cancel' },
      { text: w.t(W.clearAll), style: 'destructive', onPress: clear },
    ])
  }
  return (
    <Part title={w.t(W.privacy)}>
      <View style={{ gap: space.xl }}>
        <Txt variant="callout" tone="muted">{w.t(W.privacyBody)}</Txt>
        <View style={{ gap: space.md }}>
          <Txt variant="caption" weight="semi" tone="muted">{w.t(W.excused)}</Txt>
          <KeepHere />
        </View>
        <View style={{ gap: space.md }}>
          <Txt variant="caption" weight="semi" tone="muted">{w.t(W.moon)}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {([0, 1] as const).map((x) => <Chip key={x} selected={d.shift === x} label={w.t(x ? W.moon1 : W.moon0)} onPress={() => setPref('moon', x)} style={{ height: 40 }} />)}
          </View>
          <Txt variant="caption" tone="muted" style={{ lineHeight: 20 }}>{w.t(W.moonNote)}</Txt>
        </View>
        <PressableScale haptics="select" onPress={ask} style={{ alignSelf: 'flex-start', paddingVertical: space.md }}>
          <Txt variant="callout" weight="semi" tone="danger">{w.t(W.clearAll)}</Txt>
        </PressableScale>
      </View>
    </Part>
  )
}
