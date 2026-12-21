import { memo, useMemo, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeIn, FadeInDown, SlideInLeft, SlideInRight } from 'react-native-reanimated'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { localGregorian, localHijri, type MoonShift } from '@shared/lib/places/moon'
import { MOON, moonBasis } from '@shared/lib/places/moon-text'
import { useMoonShift } from '@shared/lib/stores/moon'
import { addDays, weekdayOf, ymdKey, type Ymd } from '@shared/lib/places/dates'
import { EVENT_SLUGS, localRange, localTimeline, occurrencesInYear, type EventOccurrence } from '@shared/lib/events/calendar'
import { EVENTS } from '@shared/lib/events/content'
import { Card, Chip, Icon, IconButton, SectionHeader, Txt, type IconName } from '@/components/ui'
import { Badge } from './bits'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, stagger } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { todayYmd } from '@/features/prayer/use-prayer'
import { daysUntil, fmtYmd, hijriMonthName } from './format'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

const SUNDAY: Ymd = { y: 2023, m: 1, d: 1 } // a Sunday, used to label weekday columns

const Cell = memo(function Cell({ hd, greg, today, friday, events, label }: { hd: number; greg: Ymd; today: boolean; friday: boolean; events: number; label: string }) {
  const { c } = useTheme()
  const { n } = useI18n()
  return (
    <View accessible accessibilityLabel={label} style={{ width: `${100 / 7}%`, aspectRatio: 0.9, padding: 2 }}>
      <View style={{ flex: 1, borderRadius: radius.md, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: today ? c.primary : friday ? c.goldSoft : 'transparent' }}>
        <Txt variant="callout" weight="bold" color={today ? c.primaryForeground : c.foreground}>
          {n(hd)}
        </Txt>
        <Txt variant="micro" color={today ? c.primaryForeground : c.mutedForeground} style={{ letterSpacing: 0, opacity: today ? 0.85 : 1 }}>
          {n(greg.d)}
        </Txt>
        {events ? <View style={{ position: 'absolute', bottom: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: today ? '#f6dc90' : c.gold }} /> : null}
      </View>
    </View>
  )
})

function EventRow({ o, i, today, shift }: { o: EventOccurrence; i: number; today: Ymd; shift: MoonShift }) {
  const { c } = useTheme()
  const { t, lang, n } = useI18n()
  const content = EVENTS[o.slug]
  const name = content.name[lang] ?? content.name.en
  const { start: first, end: last } = localRange(o, shift)
  const left = daysUntil(today, first)
  const ongoing = left < 0 && daysUntil(today, last) >= 0
  const when = ongoing ? t({ en: 'Ongoing', bn: 'চলছে', ar: 'جارٍ' }) : left === 0 ? t({ en: 'Today', bn: 'আজ', ar: 'اليوم' }) : left === 1 ? t({ en: 'Tomorrow', bn: 'আগামীকাল', ar: 'غدًا' }) : t({ en: `In ${left} days`, bn: `${n(left)} দিন পর`, ar: `بعد ${left} يومًا` })
  const range = (a: Ymd, b: Ymd) => (ymdKey(a) === ymdKey(b) ? fmtYmd(a, lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : `${fmtYmd(a, lang)} – ${fmtYmd(b, lang, { day: 'numeric', month: 'short', year: 'numeric' })}`)
  const dayRange = o.days.length > 1 && o.slug !== 'laylatul-qadr' ? `${n(o.days[0].hijriDay)}–${n(o.days[o.days.length - 1].hijriDay)}` : n(o.primary.hijriDay)
  const hijriLine = `${o.slug === 'laylatul-qadr' ? t({ en: 'Night of ', bn: 'রাত ', ar: 'ليلة ' }) : ''}${dayRange} ${hijriMonthName(lang, o.hijriMonth)} ${n(o.hijriYear)}`
  const imminent = left <= 7 && left >= -1
  return (
    <Animated.View entering={FadeInDown.springify().damping(22).delay(stagger(i, 40))}>
      <Card pad={space.lg} style={{ gap: space.sm, borderColor: imminent ? c.gold : c.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name={(content.icon in ICONS_OK ? content.icon : 'crescent') as IconName} size={40} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading" weight="bold" numberOfLines={2}>
              {name}
            </Txt>
            <Txt variant="caption" tone="muted">
              {hijriLine}
            </Txt>
          </View>
          <Badge tone={imminent ? 'gold' : 'muted'} label={when} />
        </View>
        <View style={{ height: 1, backgroundColor: c.border }} />
        <View style={{ flexDirection: 'row', gap: space.md }}>
          {shift !== 0 ? (
            <View style={{ flex: 1 }}>
              <Txt variant="micro" weight="bold" tone="muted" style={{ letterSpacing: 0 }}>
                {t(MOON.expected)}
              </Txt>
              <Txt variant="caption" weight="bold">
                {range(first, last)}
              </Txt>
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <Txt variant="micro" weight="bold" tone="muted" style={{ letterSpacing: 0 }}>
              {t({ en: 'Saudi Arabia', bn: 'সৌদি আরব', ar: 'السعودية' })}
            </Txt>
            <Txt variant="caption" weight={shift === 0 ? 'bold' : 'medium'}>
              {range(o.start, o.end)}
            </Txt>
          </View>
        </View>
      </Card>
    </Animated.View>
  )
}
const ICONS_OK: Record<string, 1> = { crescent: 1, moon: 1, kaaba: 1, mosque: 1, sparkle: 1, calendar: 1 }

export function CalendarScreen() {
  const tabInset = useTabBarInset(80)
  const { c } = useTheme()
  const { t, lang, n } = useI18n()
  const tz = usePrayerPrefs((s) => s.tz)
  const now = useNow(60_000 * 5)
  const today = todayYmd(now, tz)
  const shift = useMoonShift()
  const th = localHijri(today, shift)
  // null = the current month, whichever that is after midnight or a changed setting
  const [picked, setView] = useState<{ y: number; m: number } | null>(null)
  const view = useMemo(() => picked ?? { y: th.y, m: th.m }, [picked, th.y, th.m])
  const [dir, setDir] = useState<1 | -1>(1)

  const go = (d: 1 | -1) => {
    setDir(d)
    setView((p) => {
      const v = p ?? view
      const m = v.m + d
      return m > 12 ? { y: v.y + 1, m: 1 } : m < 1 ? { y: v.y - 1, m: 12 } : { y: v.y, m }
    })
  }
  const atToday = view.y === th.y && view.m === th.m

  const grid = useMemo(() => {
    const first = localGregorian(view.y, view.m, 1, shift)
    if (!first) return null
    const cells: { hd: number; greg: Ymd }[] = []
    for (let d = 1; d <= 30; d++) {
      const g = localGregorian(view.y, view.m, d, shift)
      if (!g) break
      cells.push({ hd: d, greg: g })
    }
    return { lead: weekdayOf(first), cells, last: cells[cells.length - 1].greg, first }
  }, [view, shift])

  // days with an event, by the reader's own dates, for the Gregorian years the visible month touches
  const marks = useMemo(() => {
    const map = new Map<string, number>()
    if (!grid) return map
    for (const gy of new Set([grid.first.y, grid.last.y])) for (const slug of EVENT_SLUGS) for (const o of occurrencesInYear(slug, gy)) for (const d of o.days) {
      const k = ymdKey(addDays(d.saudi, shift))
      map.set(k, (map.get(k) ?? 0) + 1)
    }
    return map
  }, [grid, shift])

  const upcoming = useMemo(() => localTimeline(today, shift).slice(0, 9), [today.y, today.m, today.d, shift]) // eslint-disable-line react-hooks/exhaustive-deps
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => fmtYmd(addDays(SUNDAY, i), lang, { weekday: 'short' })), [lang])
  const span = grid ? `${fmtYmd(grid.first, lang, { month: 'short', year: 'numeric' })}${grid.first.m !== grid.last.m ? ` – ${fmtYmd(grid.last, lang, { month: 'short', year: 'numeric' })}` : ''}` : ''

  return (
    <Animated.ScrollView style={{ flex: 1, backgroundColor: c.background }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: tabInset }} showsVerticalScrollIndicator={false}>
      <View style={{ paddingHorizontal: gutter, paddingTop: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <IconButton icon={lang === 'ar' ? 'chevron.right' : 'chevron.left'} label={t({ en: 'Previous month', bn: 'আগের মাস', ar: 'الشهر السابق' })} onPress={() => go(-1)} haptics="select" />
          <View style={{ flex: 1, alignItems: 'center' }} accessibilityLiveRegion="polite">
            <Txt variant="heading" script="display" weight="bold" accessibilityRole="header">
              {hijriMonthName(lang, view.m)} {n(view.y)}
            </Txt>
            <Txt variant="caption" tone="muted">
              {span}
            </Txt>
          </View>
          <IconButton icon={lang === 'ar' ? 'chevron.left' : 'chevron.right'} label={t({ en: 'Next month', bn: 'পরের মাস', ar: 'الشهر التالي' })} onPress={() => go(1)} haptics="select" />
        </View>
        {!atToday ? (
          <Animated.View entering={FadeIn} style={{ alignItems: 'center', marginTop: space.sm }}>
            <Chip label={t({ en: 'Back to today', bn: 'আজকে ফিরুন', ar: 'العودة إلى اليوم' })} onPress={() => setView(null)} />
          </Animated.View>
        ) : null}

        <Card pad={space.sm} style={{ marginTop: space.lg }}>
          <View style={{ flexDirection: 'row' }}>
            {weekdays.map((w, i) => (
              <Txt key={i} variant="micro" weight="bold" tone={i === 5 ? 'gold' : 'muted'} center style={{ width: `${100 / 7}%`, paddingVertical: space.sm, letterSpacing: 0 }}>
                {w}
              </Txt>
            ))}
          </View>
          <Animated.View key={`${view.y}-${view.m}`} entering={(dir === 1 ? SlideInRight : SlideInLeft).springify().damping(24).stiffness(260)} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {grid ? Array.from({ length: grid.lead }, (_, i) => <View key={`b${i}`} style={{ width: `${100 / 7}%`, aspectRatio: 0.9 }} />) : null}
            {grid?.cells.map((cell) => {
              const isToday = view.y === th.y && view.m === th.m && cell.hd === th.d
              return <Cell key={cell.hd} hd={cell.hd} greg={cell.greg} today={isToday} friday={weekdayOf(cell.greg) === 5} events={marks.get(ymdKey(cell.greg)) ?? 0} label={`${n(cell.hd)} ${hijriMonthName(lang, view.m)} ${n(view.y)}, ${fmtYmd(cell.greg, lang, { weekday: 'long', day: 'numeric', month: 'long' })}`} />
            })}
          </Animated.View>
        </Card>
        <View style={{ flexDirection: 'row', gap: space.lg, marginTop: space.md, paddingHorizontal: space.sm }}>
          <Legend color={c.primary} label={t({ en: 'Today', bn: 'আজ', ar: 'اليوم' })} />
          <Legend color={c.gold} label={t({ en: 'Islamic event', bn: 'ইসলামী দিবস', ar: 'مناسبة إسلامية' })} />
          <Legend color={c.goldSoft} label={t({ en: 'Friday', bn: 'শুক্রবার', ar: 'الجمعة' })} ring />
        </View>
      </View>

      <SectionHeader title={t({ en: 'Upcoming events', bn: 'আসন্ন দিবস', ar: 'المناسبات القادمة' })} />
      <View style={{ paddingHorizontal: gutter, gap: space.md }}>
        {upcoming.map((o, i) => (
          <EventRow key={`${o.slug}-${o.hijriYear}-${o.hijriMonth}`} o={o} i={i} today={today} shift={shift} />
        ))}
      </View>
      <View style={{ marginHorizontal: gutter, marginTop: space.xl }}>
        <Card variant="gold" pad={space.lg}>
          <Txt variant="caption" weight="bold" tone="gold">
            {t({ en: 'About these dates', bn: 'এই তারিখ সম্পর্কে', ar: 'حول هذه التواريخ' })}
          </Txt>
          <Txt variant="caption" style={{ marginTop: 4 }}>
            {t(moonBasis(shift))} {t(MOON.note)}
          </Txt>
          <Chip label={t(MOON.change)} accessibilityLabel={`${t(MOON.title)}: ${t(MOON.change)}`} onPress={() => router.push('/prayer/settings')} style={{ alignSelf: 'flex-start', marginTop: space.md }} />
        </Card>
      </View>
    </Animated.ScrollView>
  )
}

function Legend({ color, label, ring }: { color: string; label: string; ring?: boolean }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color, borderWidth: ring ? 1 : 0, borderColor: c.border }} />
      <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
        {label}
      </Txt>
    </View>
  )
}
