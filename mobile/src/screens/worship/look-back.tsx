import { useEffect, useMemo, useState } from 'react'
import { Platform, View } from 'react-native'
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { selectExcused, useExcused, useWorship } from '@shared/lib/stores/worship'
import type { useInsights } from '@shared/lib/worship/hooks'
import { monthView } from '@shared/lib/worship/insights'
import { PRAYER_NAME, W } from '@shared/lib/worship/text'
import { IconButton, PressableScale, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space, timing } from '@/theme/tokens'
import { DayArch, Leaf, useArt } from './art'
import { Part, useW } from './bits'

function Bar({ value }: { value: number }) {
  const { c } = useTheme()
  const art = useArt()
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = withTiming(value, timing.slow)
  }, [value, p])
  const s = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }))
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: c.secondary, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: art.lit }, s]} />
    </View>
  )
}

export function LookBack({ openDate, date, insights, onSelect }: { openDate: string; date: string; insights: ReturnType<typeof useInsights>; onSelect: (d: string) => void }) {
  const { c } = useTheme()
  const w = useW()
  const days = useWorship((s) => s.days)
  const excused = useExcused(selectExcused)
  const [y0, m0] = openDate.split('-').map(Number)
  const [back, setBack] = useState(0)
  const at = new Date(Date.UTC(y0, m0 - 1 - back, 1))
  const y = at.getUTCFullYear()
  const m = at.getUTCMonth() + 1
  const view = useMemo(() => monthView({ days }, excused, y, m, openDate), [days, excused, y, m, openDate])
  const facts = (
    [
      [insights.streak.streak > 1 ? insights.streak.streak : 0, W.inRow],
      [view.full, W.fullDays],
      [view.fasts, W.fastsKept],
    ] as const
  ).filter(([v]) => v > 0)
  const key = (art: React.ReactNode, label: string) => (
    <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{art}<Txt variant="caption" tone="muted">{label}</Txt></View>
  )
  return (
    <Part title={w.t(W.lookBack)}>
      {facts.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xxl, rowGap: space.xs, marginBottom: space.lg }}>
          {facts.map(([v, label]) => (
            <View key={label.en} accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Txt variant="title" script="display" weight="bold">{w.n(v)}</Txt>
              <Txt variant="caption" tone="muted">{w.t(label)}</Txt>
            </View>
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm }}>
        <IconButton icon={w.rtl ? 'chevron.right' : 'chevron.left'} tone="clear" iconSize={15} label={w.t(W.prevMonth)} haptics="select" onPress={() => setBack(back + 1)} />
        <Txt variant="callout" weight="semi" accessibilityLiveRegion="polite">{w.date(`${y}-${String(m).padStart(2, '0')}-01`, { month: 'long', year: 'numeric' })}</Txt>
        <IconButton icon={w.rtl ? 'chevron.left' : 'chevron.right'} tone="clear" iconSize={15} label={w.t(W.nextMonth)} haptics="select" disabled={back === 0} onPress={() => setBack(back - 1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {/* 1 March 2026 was a Sunday */}
        {Array.from({ length: 7 }, (_, i) => <Txt key={i} variant="micro" tone="muted" center numberOfLines={1} style={{ width: `${100 / 7}%`, letterSpacing: 0 }}>{w.date(`2026-03-0${i + 1}`, { weekday: w.lang === 'en' ? 'narrow' : 'short' })}</Txt>)}
      </View>
      <Animated.View key={`${y}-${m}`} entering={Platform.OS === 'web' ? undefined : FadeIn.duration(180)} style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: space.xs }}>
        {Array.from({ length: view.lead }, (_, i) => <View key={`l${i}`} style={{ width: `${100 / 7}%` }} />)}
        {view.days.map((x, i) => (
          <View key={x.date} style={{ width: `${100 / 7}%` }}>
            <PressableScale
              haptics="select" scaleTo={x.future ? 1 : 0.92} onPress={x.future ? undefined : () => onSelect(x.date)} pointerEvents={x.future ? 'none' : 'auto'}
              accessibilityState={{ selected: x.date === date, disabled: x.future }}
              accessibilityLabel={`${w.date(x.date, { day: 'numeric', month: 'long' })}. ${w.t(x.excused ? W.excused : W.prayedOf(x.prayed, w.n))}${x.fasted ? `. ${w.t(W.keyFast)}` : ''}`}
              style={{ alignItems: 'center', gap: 4, paddingVertical: 6 }}
            >
              <DayArch prayed={x.prayed} excused={x.excused} fasted={x.fasted} future={x.future} selected={x.date === date} />
              <Txt variant="micro" tone="muted" maxFontSizeMultiplier={1.2} style={{ letterSpacing: 0 }}>{w.n(i + 1)}</Txt>
            </PressableScale>
          </View>
        ))}
      </Animated.View>
      <View accessible={false} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: space.lg, rowGap: space.xs, marginTop: space.md }}>
        {key(<DayArch prayed={5} height={16} />, w.t(W.keyAll))}
        {key(<DayArch prayed={0} fasted height={16} />, w.t(W.keyFast))}
        {key(<Leaf size={15} color={c.mutedForeground} />, w.t(W.excused))}
      </View>
      {insights.rows.some((r) => r.of > 0) ? (
        <View style={{ marginTop: space.xxl, gap: space.lg }}>
          <Txt variant="caption" weight="semi" tone="muted">{w.n(w.t(W.each))}</Txt>
          {insights.rows.map((r) => (
            <View key={r.prayer} accessible style={{ gap: 6, borderRadius: radius.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md }}>
                <Txt variant="callout" weight="semi">{w.t(PRAYER_NAME[r.prayer])}</Txt>
                <Txt variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>{r.jamaah ? `${w.t(W.inJamaah(r.jamaah, w.n))} · ` : ''}{w.t(W.ofDays(r.prayed, r.of, w.n))}</Txt>
              </View>
              <Bar value={r.of ? r.prayed / r.of : 0} />
            </View>
          ))}
          {insights.streak.forgiven ? <Txt variant="caption" tone="muted">{w.t(W.graceUsed)}</Txt> : null}
        </View>
      ) : null}
    </Part>
  )
}
