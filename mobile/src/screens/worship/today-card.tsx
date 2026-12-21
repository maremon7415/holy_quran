import { View } from 'react-native'
import { router } from 'expo-router'
import { useInsights, useOwed, useWorshipDay } from '@shared/lib/worship/hooks'
import { kindText, W } from '@shared/lib/worship/text'
import { Card, Glyph, PressableScale, Txt } from '@/components/ui'
import { useAdhkarDone } from '@/features/adhkar/finished'
import { useNow } from '@/hooks/use-now'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { useW } from './bits'
import { DayWindows } from './day'

/**
 * Today's five prayers, markable in place, with a way into "My worship". Self-contained (own clock, stores and
 * margins at the sides), so it can be dropped into any screen:
 *   <WorshipTodayCard />
 * `plain` leaves out the encouraging line (the prayer tab).
 */
export function WorshipTodayCard({ plain }: { plain?: boolean }) {
  const { c } = useTheme()
  const w = useW()
  const now = useNow(20_000)
  const d = useWorshipDay(now, null, useAdhkarDone())
  const { kind } = useInsights(d.open, now)
  const { witr } = useOwed()
  return (
    <Card style={{ marginHorizontal: gutter, paddingBottom: space.md, gap: space.lg }}>
      <PressableScale onPress={() => router.push('/worship' as never)} haptics="select" scaleTo={0.99} hitSlop={8} accessibilityLabel={`${w.t(W.title)}. ${w.t(d.excused ? W.excused : W.prayedOf(d.prayed, w.n))}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Txt variant="subheading" script="display" weight="semi">{w.t(W.title)}</Txt>
          {plain ? null : <Txt variant="caption" tone="muted">{w.t(d.lateNight ? W.lateNight : kindText(kind, w.n))}</Txt>}
        </View>
        <View style={w.rtl ? { transform: [{ scaleX: -1 }] } : undefined}><Glyph name="chevron.right" size={14} color={c.mutedForeground} weight="semibold" /></View>
      </PressableScale>
      <DayWindows d={d} witr={witr} />
    </Card>
  )
}
