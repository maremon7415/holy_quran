import { memo, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeIn } from 'react-native-reanimated'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { hijriOf } from '@shared/lib/places/hijri'
import { addDays, ymdKey, type Ymd } from '@shared/lib/places/dates'
import { upcomingTimeline, type EventOccurrence } from '@shared/lib/events/calendar'
import { EVENTS } from '@shared/lib/events/content'
import { Card, Chip, Glyph, Icon, IconButton, PressCard, SectionHeader, Txt, type IconName } from '@/components/ui'
import { Segmented } from '../_shared/segmented'
import { Badge } from '../prayer/bits'
import { FeatureHero, enter } from '../more/kit'
import { daysUntil, fmtYmd, hijriMonthName } from '../prayer/format'
import { todayYmd } from '@/features/prayer/use-prayer'
import { countdown, eventDayMap, monthCells, nextEvent, shiftMonth, type Region } from '@/features/events/logic'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'
import { calmIn } from '@/theme/motion'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'

const ICONS_OK: Record<string, 1> = { crescent: 1, moon: 1, kaaba: 1, mosque: 1, sparkle: 1, calendar: 1 }
const SUNDAY: Ymd = { y: 2023, m: 1, d: 1 }
type Lang = 'en' | 'bn' | 'ar'

const nameOf = (o: EventOccurrence, lang: Lang) => EVENTS[o.slug].name[lang] ?? EVENTS[o.slug].name.en
const iconOf = (o: EventOccurrence) => (EVENTS[o.slug].icon in ICONS_OK ? EVENTS[o.slug].icon : 'crescent') as IconName

function hijriLine(o: EventOccurrence, lang: Lang, n: (x: number | string) => string, night: string) {
  const days = o.days.length > 1 && o.slug !== 'laylatul-qadr' ? `${n(o.days[0].hijriDay)}–${n(o.days[o.days.length - 1].hijriDay)}` : n(o.primary.hijriDay)
  return `${o.slug === 'laylatul-qadr' ? night : ''}${days} ${hijriMonthName(lang, o.hijriMonth)} ${n(o.hijriYear)}`
}

function dateRange(a: Ymd, b: Ymd, lang: Lang) {
  return ymdKey(a) === ymdKey(b) ? fmtYmd(a, lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : `${fmtYmd(a, lang)} – ${fmtYmd(b, lang, { day: 'numeric', month: 'short', year: 'numeric' })}`
}

/** days / hours / minutes / seconds; only this component re-renders every second */
function Countdown({ to }: { to: number }) {
  const { t, n } = useI18n()
  const now = useNow(1000)
  const cd = countdown(to - now)
  const cells = [
    { v: cd.days, l: t({ en: 'days', bn: 'দিন', ar: 'يوم' }) },
    { v: cd.hours, l: t({ en: 'hrs', bn: 'ঘণ্টা', ar: 'ساعة' }) },
    { v: cd.minutes, l: t({ en: 'min', bn: 'মিনিট', ar: 'دقيقة' }) },
    { v: cd.seconds, l: t({ en: 'sec', bn: 'সেকেন্ড', ar: 'ثانية' }) },
  ]
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={t({ en: `${cd.days} days, ${cd.hours} hours, ${cd.minutes} minutes`, bn: `${n(cd.days)} দিন, ${n(cd.hours)} ঘণ্টা, ${n(cd.minutes)} মিনিট`, ar: `${n(cd.days)} يومًا و${n(cd.hours)} ساعة و${n(cd.minutes)} دقيقة` })} style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
      {cells.map((x, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: space.sm, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.12)', borderCurve: 'continuous' }}>
          <Txt variant="title" script="display" weight="bold" color="#ffffff" style={{ fontVariant: ['tabular-nums'] }}>
            {n(String(x.v).padStart(i === 0 ? 1 : 2, '0'))}
          </Txt>
          <Txt variant="micro" color="rgba(255,255,255,0.75)" style={{ letterSpacing: 0 }}>
            {x.l}
          </Txt>
        </View>
      ))}
    </View>
  )
}

function EventCard({ o, i, today, region }: { o: EventOccurrence; i: number; today: Ymd; region: Region }) {
  const { c } = useTheme()
  const { t, lang, n } = useI18n()
  const bd = region === 'bangladesh'
  const a = bd ? o.bdStart : o.start
  const b = bd ? o.bdEnd : o.end
  const left = daysUntil(today, a)
  const ongoing = left < 0 && daysUntil(today, b) >= 0
  const when = ongoing ? t({ en: 'Ongoing', bn: 'চলছে', ar: 'جارٍ' }) : left === 0 ? t({ en: 'Today', bn: 'আজ', ar: 'اليوم' }) : left === 1 ? t({ en: 'Tomorrow', bn: 'আগামীকাল', ar: 'غدًا' }) : t({ en: `In ${left} days`, bn: `${n(left)} দিন পর`, ar: `بعد ${n(left)} يومًا` })
  const imminent = ongoing || (left >= 0 && left <= 7)
  return (
    <Animated.View entering={calmIn(i)}>
      <Card pad={space.lg} style={{ gap: space.sm, borderColor: imminent ? c.gold : c.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name={iconOf(o)} size={40} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading" weight="bold" numberOfLines={2}>
              {nameOf(o, lang)}
            </Txt>
            <Txt variant="caption" tone="muted">
              {hijriLine(o, lang, n, t({ en: 'Night of ', bn: 'রাত ', ar: 'ليلة ' }))}
            </Txt>
          </View>
          <Badge tone={imminent ? 'gold' : 'muted'} label={when} />
        </View>
        <Txt variant="caption" weight="semi">
          {dateRange(a, b, lang)}
        </Txt>
      </Card>
    </Animated.View>
  )
}

const Cell = memo(function Cell({ day, selected, today, marked, label, onPress }: { day: Ymd; selected: boolean; today: boolean; marked: boolean; label: string; onPress: () => void }) {
  const { c } = useTheme()
  const { n } = useI18n()
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
      <View style={{ flex: 1, borderRadius: radius.md, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? c.primary : today ? c.accent : 'transparent', borderWidth: today && !selected ? 1 : 0, borderColor: c.primary }}>
        <Txt variant="callout" weight={marked || today ? 'bold' : 'regular'} color={selected ? c.primaryForeground : c.foreground}>
          {n(day.d)}
        </Txt>
        {marked ? <View style={{ position: 'absolute', bottom: 5, width: 5, height: 5, borderRadius: 3, backgroundColor: selected ? '#f6dc90' : c.gold }} /> : null}
      </View>
    </Pressable>
  )
})

function MonthView({ today, region }: { today: Ymd; region: Region }) {
  const { t, lang, n } = useI18n()
  const { c } = useTheme()
  const [view, setView] = useState({ y: today.y, m: today.m })
  const [sel, setSel] = useState<Ymd>(today)
  const cells = useMemo(() => monthCells(view.y, view.m), [view])
  const marks = useMemo(() => eventDayMap([view.y - 1, view.y, view.y + 1], region), [view.y, region])
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => fmtYmd(addDays(SUNDAY, i), lang, { weekday: 'short' })), [lang])
  const title = fmtYmd({ ...view, d: 1 }, lang, { month: 'long', year: 'numeric' })
  const atToday = view.y === today.y && view.m === today.m
  const go = (d: 1 | -1) => setView((v) => shiftMonth(v, d))
  const selEvents = marks.get(ymdKey(sel)) ?? []
  const selHijri = hijriOf(sel)
  return (
    <View style={{ paddingHorizontal: gutter, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <IconButton icon={lang === 'ar' ? 'chevron.right' : 'chevron.left'} label={t({ en: 'Previous month', bn: 'আগের মাস', ar: 'الشهر السابق' })} onPress={() => go(-1)} haptics="select" />
        <View style={{ flex: 1, alignItems: 'center' }} accessibilityLiveRegion="polite">
          <Txt variant="heading" script="display" weight="bold" accessibilityRole="header">
            {title}
          </Txt>
        </View>
        <IconButton icon={lang === 'ar' ? 'chevron.left' : 'chevron.right'} label={t({ en: 'Next month', bn: 'পরের মাস', ar: 'الشهر التالي' })} onPress={() => go(1)} haptics="select" />
      </View>
      {!atToday ? (
        <Animated.View entering={FadeIn} style={{ alignItems: 'center' }}>
          <Chip
            label={t({ en: 'Back to today', bn: 'আজকে ফিরুন', ar: 'العودة إلى اليوم' })}
            onPress={() => {
              setView({ y: today.y, m: today.m })
              setSel(today)
            }}
          />
        </Animated.View>
      ) : null}
      <Card pad={space.sm}>
        <View style={{ flexDirection: 'row' }}>
          {weekdays.map((w, i) => (
            <Txt key={i} variant="micro" weight="bold" tone={i === 5 ? 'gold' : 'muted'} center style={{ width: `${100 / 7}%`, paddingVertical: space.sm, letterSpacing: 0 }}>
              {w}
            </Txt>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {Array.from({ length: cells.lead }, (_, i) => (
            <View key={`b${i}`} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />
          ))}
          {cells.days.map((d) => {
            const k = ymdKey(d)
            return <Cell key={k} day={d} selected={k === ymdKey(sel)} today={k === ymdKey(today)} marked={marks.has(k)} label={fmtYmd(d, lang, { weekday: 'long', day: 'numeric', month: 'long' })} onPress={() => setSel(d)} />
          })}
        </View>
      </Card>
      <Card variant="soft" pad={space.lg} style={{ gap: space.sm }}>
        <Txt variant="callout" weight="bold">
          {fmtYmd(sel, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </Txt>
        <Txt variant="caption" tone="muted">
          {n(selHijri.d)} {hijriMonthName(lang, selHijri.m)} {n(selHijri.y)}
        </Txt>
        {selEvents.length ? (
          selEvents.map((e) => (
            <View key={e.occ.slug + e.occ.hijriYear + e.occ.hijriMonth} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.gold }} />
              <Txt variant="callout" weight="semi" style={{ flex: 1 }}>
                {nameOf(e.occ, lang)}
              </Txt>
            </View>
          ))
        ) : (
          <Txt variant="caption" tone="muted">
            {t({ en: 'No Islamic event on this day.', bn: 'এই দিনে কোনো ইসলামী দিবস নেই।', ar: 'لا مناسبة إسلامية في هذا اليوم.' })}
          </Txt>
        )}
      </Card>
    </View>
  )
}

export function EventsScreen() {
  const tabInset = useTabBarInset(48)
  const { c } = useTheme()
  const { t, lang, n } = useI18n()
  const tz = usePrayerPrefs((s) => s.tz)
  const now = useNow(60_000)
  const today = todayYmd(now, tz)
  const [region, setRegion] = useState<Region>(() => (!tz || tz.startsWith('Asia/Dhaka') || tz.startsWith('Asia/Kolkata') || tz.startsWith('Asia/Karachi') ? 'bangladesh' : 'saudi'))
  const [mode, setMode] = useState<'upcoming' | 'month'>('upcoming')
  const next = nextEvent(now, today, region)
  const list = upcomingTimeline(addDays(today, -1), 12).filter((o) => o !== next?.occ)
  const nextHijri = next ? hijriLine(next.occ, lang, n, t({ en: 'Night of ', bn: 'রাত ', ar: 'ليلة ' })) : ''
  const a = next ? (region === 'bangladesh' ? next.occ.bdStart : next.occ.start) : null
  const b = next ? (region === 'bangladesh' ? next.occ.bdEnd : next.occ.end) : null

  return (
    <Animated.ScrollView style={{ flex: 1 }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: tabInset }} showsVerticalScrollIndicator={false}>
      <FeatureHero
        icon={next ? iconOf(next.occ) : 'calendar'}
        eyebrow={next?.ongoing ? t({ en: 'Happening now', bn: 'এখন চলছে', ar: 'يحدث الآن' }) : t({ en: 'Next event', bn: 'পরবর্তী দিবস', ar: 'المناسبة القادمة' })}
        title={next ? nameOf(next.occ, lang) : t({ en: 'Islamic events', bn: 'ইসলামী দিবস', ar: 'المناسبات الإسلامية' })}
        subtitle={next && a && b ? `${nextHijri}\n${dateRange(a, b, lang)}` : undefined}
      >
        {next && !next.ongoing ? <Countdown to={next.startMs} /> : null}
      </FeatureHero>

      <View style={{ paddingHorizontal: gutter, marginTop: space.lg, gap: space.md }}>
        <Animated.View entering={enter(1)}>
          <Segmented<'upcoming' | 'month'> value={mode} onChange={setMode} options={[{ value: 'upcoming', label: t({ en: 'Upcoming', bn: 'আসন্ন', ar: 'القادمة' }) }, { value: 'month', label: t({ en: 'Month', bn: 'মাস', ar: 'الشهر' }) }]} />
        </Animated.View>
        <Animated.View entering={enter(2)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Txt variant="caption" tone="muted">
            {t({ en: 'Dates for', bn: 'তারিখ', ar: 'التواريخ حسب' })}
          </Txt>
          <Chip selected={region === 'saudi'} label={t({ en: 'Saudi Arabia', bn: 'সৌদি আরব', ar: 'السعودية' })} onPress={() => setRegion('saudi')} />
          <Chip selected={region === 'bangladesh'} label={t({ en: 'Bangladesh', bn: 'বাংলাদেশ', ar: 'بنغلاديش' })} onPress={() => setRegion('bangladesh')} />
        </Animated.View>
      </View>

      {mode === 'upcoming' ? (
        <>
          <SectionHeader title={t({ en: 'Coming up', bn: 'আসছে', ar: 'قادمًا' })} />
          <View style={{ paddingHorizontal: gutter, gap: space.md }}>
            {list.slice(0, 10).map((o, i) => (
              <EventCard key={`${o.slug}-${o.hijriYear}-${o.hijriMonth}`} o={o} i={i} today={today} region={region} />
            ))}
          </View>
        </>
      ) : (
        <View style={{ marginTop: space.lg }}>
          <MonthView today={today} region={region} />
        </View>
      )}

      <View style={{ paddingHorizontal: gutter, marginTop: space.xl, gap: space.md }}>
        <PressCard onPress={() => router.push('/hijri' as never)} accessibilityLabel={t({ en: 'Hijri date converter', bn: 'হিজরি তারিখ কনভার্টার', ar: 'محوّل التاريخ الهجري' })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name="calendar" size={40} />
            <View style={{ flex: 1 }}>
              <Txt variant="subheading" weight="bold">
                {t({ en: 'Hijri date converter', bn: 'হিজরি তারিখ কনভার্টার', ar: 'محوّل التاريخ الهجري' })}
              </Txt>
              <Txt variant="caption" tone="muted">
                {t({ en: 'Hijri ⇄ Gregorian, either way', bn: 'হিজরি ⇄ ইংরেজি, দুই দিকেই', ar: 'هجري ⇄ ميلادي في الاتجاهين' })}
              </Txt>
            </View>
            <Glyph name={lang === 'ar' ? 'chevron.left' : 'chevron.right'} size={14} color={c.mutedForeground} />
          </View>
        </PressCard>
        <Card variant="gold" pad={space.lg}>
          <Txt variant="caption" weight="bold" tone="gold">
            {t({ en: 'About these dates', bn: 'এই তারিখ সম্পর্কে', ar: 'حول هذه التواريخ' })}
          </Txt>
          <Txt variant="caption" style={{ marginTop: 4 }}>
            {t({
              en: 'Saudi dates follow the Umm al-Qura calendar. In Bangladesh and South Asia months start by local moon sighting, so dates are usually one day later. The Bangladesh dates are an expectation (Saudi + 1 day), not an announcement.',
              bn: 'সৌদি তারিখ উম্মুল কুরা ক্যালেন্ডার অনুযায়ী। বাংলাদেশ ও দক্ষিণ এশিয়ায় স্থানীয় চাঁদ দেখার ভিত্তিতে মাস শুরু হয়, তাই তারিখ সাধারণত একদিন পরে হয়। বাংলাদেশের তারিখ একটি সম্ভাব্য হিসাব (সৌদি + ১ দিন), ঘোষণা নয়।',
              ar: 'تتبع التواريخ السعودية تقويم أم القرى. في بنغلاديش وجنوب آسيا يبدأ الشهر برؤية الهلال محليًا فيكون التاريخ غالبًا بعد يوم. التواريخ البنغلاديشية توقّع (السعودية + يوم) وليست إعلانًا.',
            })}
          </Txt>
        </Card>
      </View>
    </Animated.ScrollView>
  )
}
