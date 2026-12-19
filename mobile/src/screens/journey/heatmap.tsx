import { memo, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { G, Rect } from 'react-native-svg'
import Animated, { FadeIn, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { useEffect } from 'react'
import { Card, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { ease, space } from '@/theme/tokens'
import { heatGrid, type HeatCell } from '@/features/journey/stats'

const AG = Animated.createAnimatedComponent(G)
const GAP = 4
const WEEKS = 12
const LEVEL_OPACITY = [0, 0.3, 0.52, 0.76, 1] as const

function Column({ col, cells, size, fill, selected, reduced }: { col: number; cells: HeatCell[]; size: number; fill: (c: HeatCell) => { fill: string; opacity: number }; selected: string | null; reduced: boolean }) {
  const o = useSharedValue(reduced ? 1 : 0)
  useEffect(() => {
    if (!reduced) o.value = withDelay(120 + col * 38, withTiming(1, { duration: 320, easing: ease }))
  }, [col, o, reduced])
  const props = useAnimatedProps(() => ({ opacity: o.value }))
  const { c } = useTheme()
  return (
    <AG animatedProps={props}>
      {cells.map((cell) => {
        const f = fill(cell)
        return <Rect key={cell.date} x={cell.col * (size + GAP)} y={cell.row * (size + GAP)} width={size} height={size} rx={size * 0.3} fill={f.fill} fillOpacity={f.opacity} stroke={selected === cell.date ? c.gold : 'none'} strokeWidth={2} />
      })}
    </AG>
  )
}

/** 12-week GitHub-style grid in SVG: columns fade in left→right, tap a day for its count. */
export const Heatmap = memo(function Heatmap({ data }: { data: Record<string, number> }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const reduced = useReducedMotion()
  const [w, setW] = useState(0)
  const [sel, setSel] = useState<string | null>(null)
  const g = useMemo(() => heatGrid(data, WEEKS), [data])
  const size = w > 0 ? Math.floor((w - GAP * (WEEKS - 1)) / WEEKS) : 0
  const height = size * 7 + GAP * 6
  const locale = lang === 'bn' ? 'bn-BD' : lang === 'ar' ? 'ar' : 'en-US'
  const fill = (cell: HeatCell) => (cell.future ? { fill: c.muted, opacity: 0 } : cell.level === 0 ? { fill: c.muted, opacity: 1 } : { fill: c.primary, opacity: LEVEL_OPACITY[cell.level] })
  const cols = useMemo(() => Array.from({ length: WEEKS }, (_, i) => g.cells.filter((x) => x.col === i)), [g])
  const selected = sel ? g.cells.find((x) => x.date === sel) : null
  const onPress = (x: number, y: number) => {
    const col = Math.floor(x / (size + GAP))
    const row = Math.floor(y / (size + GAP))
    const cell = g.cells.find((k) => k.col === col && k.row === row)
    if (cell && !cell.future) {
      haptic.select()
      setSel(cell.date === sel ? null : cell.date)
    }
  }
  const fmtDay = (d: string) => new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${d}T12:00:00`))
  const summary = t({ en: `${g.total} ayahs across ${g.activeDays} active days`, bn: `${n(g.activeDays)} সক্রিয় দিনে ${n(g.total)}টি আয়াত`, ar: `${n(g.total)} آية في ${n(g.activeDays)} يومًا` })
  return (
    <Card>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <View style={{ height: 16, marginBottom: space.xs }}>
          {size > 0 &&
            g.months.map((m) => (
              <Txt key={m.col} variant="micro" tone="muted" style={{ position: 'absolute', start: m.col * (size + GAP) }}>
                {new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(2026, m.month, 1))}
              </Txt>
            ))}
        </View>
        {size > 0 ? (
          <Pressable accessibilityRole="image" accessibilityLabel={`${t({ en: 'Reading activity, last 12 weeks.', bn: 'গত ১২ সপ্তাহের পড়ার কার্যক্রম।', ar: 'نشاط القراءة في آخر ١٢ أسبوعًا.' })} ${summary}`} onPress={(e) => onPress(e.nativeEvent.locationX, e.nativeEvent.locationY)}>
            <Svg width={w} height={height}>
              {cols.map((cells, i) => (
                <Column key={i} col={i} cells={cells} size={size} fill={fill} selected={sel} reduced={reduced} />
              ))}
            </Svg>
          </Pressable>
        ) : (
          <View style={{ height: 120 }} />
        )}
      </View>
      <Animated.View key={sel ?? 'none'} entering={FadeIn.duration(160)} style={{ minHeight: 20, marginTop: space.md }}>
        <Txt variant="caption" tone={selected ? 'fg' : 'muted'} weight={selected ? 'bold' : 'medium'}>
          {selected ? `${fmtDay(selected.date)}: ${n(selected.n)} ${t({ en: 'ayahs', bn: 'আয়াত', ar: 'آية' })}` : summary}
        </Txt>
      </Animated.View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.xs }}>
        <Txt variant="micro" tone="muted">
          {t({ en: 'Less', bn: 'কম', ar: 'أقل' })}
        </Txt>
        {[0, 1, 2, 3, 4].map((l) => (
          <View key={l} style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: l === 0 ? c.muted : c.primary, opacity: l === 0 ? 1 : LEVEL_OPACITY[l] }} />
        ))}
        <Txt variant="micro" tone="muted">
          {t({ en: 'More', bn: 'বেশি', ar: 'أكثر' })}
        </Txt>
      </View>
    </Card>
  )
})
