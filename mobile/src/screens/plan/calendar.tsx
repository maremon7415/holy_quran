import { useMemo, useState } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { planCalendar, type CalendarDay, type DayState } from '@shared/lib/plans'
import { Button, Card, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { calmIn } from '@/theme/motion'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { dateLabel, juzLabel, rangeLabel } from './format'
import { readFrom, type ActivePlan } from './use-plan'

/** progress calendar: one cell per plan day (done / part-read / today / missed / upcoming); tap a day for its portion */
export function PlanCalendar({ a }: { a: ActivePlan }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const [sel, setSel] = useState<number | null>(null)
  const cells = useMemo(() => planCalendar(a.plan, a.today), [a.plan, a.today])
  const dense = a.plan.days > 62

  const fill = (s: DayState) => ({ done: c.primary, partial: c.primary + '59', today: c.goldSoft, missed: c.destructive + '26', future: c.muted })[s]
  const ink = (s: DayState) => (s === 'done' ? c.primaryForeground : s === 'missed' ? c.destructive : c.foreground)
  const name: Record<DayState, string> = {
    done: t({ en: 'done', bn: 'সম্পন্ন', ar: 'تم' }),
    partial: t({ en: 'partly read', bn: 'আংশিক', ar: 'جزئي' }),
    today: t({ en: 'today', bn: 'আজ', ar: 'اليوم' }),
    missed: t({ en: 'missed', bn: 'বাদ', ar: 'فائت' }),
    future: t({ en: 'upcoming', bn: 'আসন্ন', ar: 'قادم' }),
  }
  const chosen: CalendarDay | null = sel != null ? (cells[sel] ?? null) : null
  const size = dense ? 14 : 34

  return (
    <Card style={{ marginHorizontal: gutter }}>
      <View accessibilityRole="list" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: dense ? 4 : 6 }}>
        {cells.map((d) => (
          <PressableScale
            key={d.index}
            haptics="select"
            scaleTo={0.9}
            onPress={() => setSel(sel === d.index ? null : d.index)}
            accessibilityLabel={`${t({ en: 'Day', bn: 'দিন', ar: 'يوم' })} ${n(d.index + 1)}, ${dateLabel(d.date, lang)}, ${juzLabel(t, n, d.portion)}, ${name[d.state]}`}
            accessibilityState={{ selected: sel === d.index }}
            hitSlop={dense ? 3 : 0}
            style={{
              width: size,
              height: size,
              borderRadius: dense ? 4 : 10,
              borderCurve: 'continuous',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: fill(d.state),
              borderWidth: d.state === 'today' ? 2 : sel === d.index ? 2 : 0,
              borderColor: d.state === 'today' ? c.gold : c.primary,
            }}>
            {dense ? null : (
              <Txt variant="micro" weight="semi" color={ink(d.state)} style={{ fontVariant: ['tabular-nums'] }}>
                {n(d.index + 1)}
              </Txt>
            )}
          </PressableScale>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.md }}>
        {(['done', 'partial', 'today', 'missed', 'future'] as DayState[]).map((s) => (
          <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: fill(s), borderWidth: s === 'today' ? 1.5 : 0, borderColor: c.gold }} />
            <Txt variant="micro" tone="muted">
              {name[s]}
            </Txt>
          </View>
        ))}
      </View>
      {chosen ? (
        <Animated.View key={chosen.index} entering={calmIn(0)} style={{ marginTop: space.md, backgroundColor: c.secondary, borderRadius: 16, padding: space.md, gap: 2 }}>
          <Txt variant="callout" weight="bold">
            {t({ en: `Day ${chosen.index + 1}`, bn: `দিন ${n(chosen.index + 1)}`, ar: `اليوم ${n(chosen.index + 1)}` })} · {dateLabel(chosen.date, lang)} · {name[chosen.state]}
          </Txt>
          <Txt variant="caption" tone="muted">
            {juzLabel(t, n, chosen.portion)} · {rangeLabel(lang, n, chosen.portion)}
          </Txt>
          <View style={{ alignItems: 'flex-start', marginTop: space.sm }}>
            <Button label={t({ en: 'Open in the reader', bn: 'রিডারে খুলুন', ar: 'افتح في القارئ' })} size="sm" kind="secondary" icon="book" onPress={() => readFrom(chosen.portion.from)} />
          </View>
        </Animated.View>
      ) : null}
    </Card>
  )
}
