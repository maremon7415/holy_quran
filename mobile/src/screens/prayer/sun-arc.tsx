import { useCallback, memo, useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import Svg, { Circle, ClipPath, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg'
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { Card, Icon, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, space, spring } from '@/theme/tokens'
import { uiFont, useI18n } from '@/hooks/use-i18n'
import type { DayTimes, PrayerKey } from '@shared/lib/prayer/times'

// same geometry as the website's sun arc (components/prayer/sun-arc.tsx)
const W = 400, H = 180, X0 = 24, X1 = 376, HOR = 138, AMP = 104

const MARKS: { key: PrayerKey; label: { en: string; bn: string; ar: string } }[] = [
  { key: 'fajr', label: { en: 'Fajr', bn: 'ফজর', ar: 'الفجر' } },
  { key: 'sunrise', label: { en: 'Sun', bn: 'সূর্যোদয়', ar: 'الشروق' } },
  { key: 'dhuhr', label: { en: 'Dhuhr', bn: 'যোহর', ar: 'الظهر' } },
  { key: 'asr', label: { en: 'Asr', bn: 'আসর', ar: 'العصر' } },
  { key: 'maghrib', label: { en: 'Maghrib', bn: 'মাগরিব', ar: 'المغرب' } },
  { key: 'isha', label: { en: 'Isha', bn: 'এশা', ar: 'العشاء' } },
]

/**
 * The sun's path through the day with every prayer marked on it — the website's signature prayer visual.
 * Gold trail = time already passed; the sun (moon at night) springs along the curve with a breathing halo.
 */
export const SunArc = memo(function SunArc({ day, now, nextKey }: { day: DayTimes; now: number; nextKey: PrayerKey | null }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const reduced = useReducedMotion()
  const [w, setW] = useState(0)
  const tm = day.times
  const sunrise = tm.sunrise
  const sunset = tm.maghrib
  const start = tm.fajr - 20 * 60_000
  const end = tm.isha + 20 * 60_000

  const geo = useMemo(() => {
    const xOf = (x: number) => X0 + ((x - start) / (end - start)) * (X1 - X0)
    const yOf = (x: number) => HOR - AMP * Math.sin((Math.PI * (x - sunrise)) / (sunset - sunrise)) * (x >= sunrise && x <= sunset ? 1 : 0.28)
    const pts = (to: number) => {
      const n = 80
      let d = ''
      for (let i = 0; i <= n; i++) {
        const x = start + ((to - start) * i) / n
        d += `${i ? 'L' : 'M'}${xOf(x).toFixed(1)},${yOf(x).toFixed(1)}`
      }
      return d
    }
    return { xOf, yOf, pts, full: pts(end) }
  }, [start, end, sunrise, sunset])

  // labels that would overlap (e.g. Maghrib/Isha in winter) step down to a second row
  const labelRows = useMemo(() => {
    const lastX = [-Infinity, -Infinity]
    return MARKS.map((m) => {
      const label = t(m.label)
      const x = geo.xOf(tm[m.key])
      const half = label.length * 3.2 + 4
      const row = x - half < lastX[0] ? 1 : 0
      lastX[row] = x + half
      return { key: m.key, label, x, row }
    })
  }, [geo, tm, t])

  const clamped = Math.min(Math.max(now, start), end)
  const done = geo.pts(clamped)
  const isDay = now >= sunrise && now <= sunset
  const scale = w / W
  const sx = useSharedValue(geo.xOf(clamped))
  const sy = useSharedValue(geo.yOf(clamped))
  const halo = useSharedValue(0)

  useEffect(() => {
    const x = geo.xOf(clamped), y = geo.yOf(clamped)
    sx.value = reduced ? x : withSpring(x, spring.soft)
    sy.value = reduced ? y : withSpring(y, spring.soft)
  }, [clamped, geo, reduced, sx, sy])
  // loops only while the screen is focused: tabs stay mounted behind other screens
  useFocusEffect(
    useCallback(() => {
      if (reduced) return
      halo.set(0) // withRepeat rewinds to where it started
      halo.set(withRepeat(withSequence(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.quad) })), -1, false))
      return () => cancelAnimation(halo)
    }, [halo, reduced]),
  )

  const sun = useAnimatedStyle(() => ({ transform: [{ translateX: sx.value * scale - 22 }, { translateY: sy.value * scale - 22 }] }))
  const haloSt = useAnimatedStyle(() => ({ transform: [{ scale: 0.8 + halo.value * 0.3 }] }))

  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ marginHorizontal: gutter, marginBottom: space.md }}>
      <Card pad={space.md}>
        <Txt variant="caption" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: space.xs, marginStart: space.xs }}>
          {t({ en: 'The day’s path', bn: 'দিনের পথ', ar: 'مسار اليوم' })}
        </Txt>
        <View
          onLayout={(e) => setW(e.nativeEvent.layout.width)}
          style={{ width: '100%', aspectRatio: W / H }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t({ en: 'Sun path through the day with prayer times', bn: 'নামাজের সময়সহ দিনের সূর্যপথ', ar: 'مسار الشمس خلال اليوم مع أوقات الصلاة' })}>
          {w > 0 ? (
            <>
              <Svg width={w} height={(w * H) / W} viewBox={`0 0 ${W} ${H}`}>
                <Defs>
                  <ClipPath id="above">
                    <Rect x={0} y={0} width={W} height={HOR} />
                  </ClipPath>
                  <LinearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
                    <Stop offset="0" stopColor={c.gold} stopOpacity={0.28} />
                    <Stop offset="1" stopColor={c.gold} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Path d={`${geo.full} L${X1},${HOR} L${X0},${HOR} Z`} clipPath="url(#above)" fill="url(#sky)" />
                <Line x1={0} x2={W} y1={HOR} y2={HOR} stroke={c.border} strokeWidth={1} />
                <Path d={geo.full} fill="none" stroke={c.mutedForeground} strokeOpacity={0.4} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
                <Path d={done} fill="none" stroke={c.gold} strokeWidth={3} strokeLinecap="round" />
                {MARKS.map((m) => {
                  const at = tm[m.key]
                  const x = geo.xOf(at), y = geo.yOf(at)
                  const active = m.key === nextKey
                  return (
                    <Circle key={m.key} cx={x} cy={y} r={active ? 5.5 : 4} fill={active ? c.primary : at < now ? c.gold : c.card} stroke={active || at < now ? c.card : c.gold} strokeWidth={2} />
                  )
                })}
                {labelRows.map(({ key, label, x, row }) => (
                  <SvgText key={`l-${key}`} x={x} y={HOR + 20 + row * 14} textAnchor="middle" fontSize={11} fontFamily={uiFont(lang, 'semi')} fill={key === nextKey ? c.primary : c.mutedForeground}>
                    {label}
                  </SvgText>
                ))}
              </Svg>
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, sun]}>
                <Animated.View style={[{ position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: isDay ? c.goldSoft : c.accent, opacity: 0.9 }, haloSt]} />
                <Icon name={isDay ? 'sun' : 'moon'} size={26} />
              </Animated.View>
            </>
          ) : null}
        </View>
      </Card>
    </Animated.View>
  )
})
