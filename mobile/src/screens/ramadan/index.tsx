import { memo, useEffect, useMemo } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { duaBySlug } from '@shared/data/content/duas'
import type { Ymd } from '@shared/lib/places/dates'
import { Button, Card, Icon, SectionHeader, StateView, Txt } from '@/components/ui'
import { Segmented } from '../_shared/segmented'
import { ArabicText, FeatureHero, Label, Pill, enter } from '../more/kit'
import { daysUntil, fmtYmd, hijriMonthName } from '../prayer/format'
import { RamadanAlarms } from './alarms'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'
import { countdown } from '@/features/events/logic'
import { fastProgress, khatmJuz, nextFastingEvent, ramadanStatus, ramadanTimetable, type RamadanDay } from '@/features/prayer/ramadan'
import { useRamadanPrefs } from '@/features/notifications/ramadan-prefs'
import { fmtClock, fmtCountdown, todayYmd } from '@/features/prayer/use-prayer'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'

const SUHOOR_HADITH = {
  ar: 'تَسَحَّرُوا فَإِنَّ فِي السَّحُورِ بَرَكَةً',
  en: 'Eat suhoor, for in suhoor there is blessing.',
  bn: 'তোমরা সাহরী খাও, কারণ সাহরীতে বরকত রয়েছে।',
  ref: 'Sahih al-Bukhari 1923; Sahih Muslim 1095',
}

export function RamadanScreen() {
  const { c } = useTheme()
  const { t, lang, n } = useI18n()
  const tabInset = useTabBarInset(80)
  const loc = useAppStore((s) => s.location)
  const method = useAppStore((s) => s.prayerMethod)
  const madhab = usePrayerPrefs((s) => s.madhab)
  const tz = usePrayerPrefs((s) => s.tz)
  const shift = useRamadanPrefs((s) => s.shift)
  const setShift = useRamadanPrefs((s) => s.setShift)
  const now = useNow(10_000)
  const today = todayYmd(now, tz)
  const status = useMemo(() => ramadanStatus(today, shift), [today.y, today.m, today.d, shift]) // eslint-disable-line react-hooks/exhaustive-deps
  const hasLoc = loc.latitude != null && loc.longitude != null
  const days = useMemo(() => (hasLoc ? ramadanTimetable(status.span, { lat: loc.latitude!, lon: loc.longitude!, method, madhab }) : []), [hasLoc, loc.latitude, loc.longitude, method, madhab, status.span])
  const title = t({ en: 'Ramadan', bn: 'রমজান', ar: 'رمضان' })

  if (!hasLoc) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, justifyContent: 'center' }}>
        <Stack.Screen options={{ title }} />
        <StateView
          icon="crescent"
          title={t({ en: 'Choose your location', bn: 'আপনার অবস্থান বেছে নিন', ar: 'اختر موقعك' })}
          body={t({ en: 'Suhoor and iftar times follow the prayer times of your city.', bn: 'সেহরি ও ইফতারের সময় আপনার শহরের নামাজের সময় অনুযায়ী হয়।', ar: 'تتبع أوقات السحور والإفطار أوقات الصلاة في مدينتك.' })}
          action={t({ en: 'Set location', bn: 'অবস্থান দিন', ar: 'تحديد الموقع' })}
          onAction={() => router.push('/prayer')}
        />
      </View>
    )
  }

  const during = status.phase === 'during'
  const ev = during ? nextFastingEvent(days, now) : null
  const todayRow = during ? days[status.day - 1] : undefined
  const year = n(status.span.hijriYear)
  const startLabel = fmtYmd(status.span.start, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <Animated.ScrollView style={{ flex: 1, backgroundColor: c.background }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: tabInset, gap: space.md }} showsVerticalScrollIndicator={false}>
      <Stack.Screen options={{ title }} />
      <FeatureHero
        icon="crescent"
        eyebrow={`${hijriMonthName(lang, 9)} ${year}`}
        title={during ? t({ en: `Day ${status.day} of ${status.span.days}`, bn: `${n(status.day)} / ${n(status.span.days)} রমজান`, ar: `اليوم ${n(status.day)} من ${n(status.span.days)}` }) : t({ en: `Ramadan ${year} begins soon`, bn: `রমজান ${year} আসছে`, ar: `رمضان ${year} قادم` })}
        arabic="رَمَضَان"
        subtitle={during ? (ev ? t({ en: ev.kind === 'suhoor' ? 'Until suhoor ends' : 'Until iftar', bn: ev.kind === 'suhoor' ? 'সেহরির শেষ সময় পর্যন্ত' : 'ইফতার পর্যন্ত', ar: ev.kind === 'suhoor' ? 'حتى نهاية السحور' : 'حتى الإفطار' }) : t({ en: 'The last iftar of Ramadan has passed. Eid Mubarak in advance.', bn: 'রমজানের শেষ ইফতার হয়ে গেছে। অগ্রিম ঈদ মোবারক।', ar: 'انقضى آخر إفطار في رمضان. عيد مبارك.' })) : t({ en: `Expected start: ${startLabel}`, bn: `সম্ভাব্য শুরু: ${startLabel}`, ar: `بداية متوقعة: ${startLabel}` })}>
        {during ? ev ? <FastCountdown to={ev.at} start={ev.fastStart} /> : null : <StartCountdown to={new Date(status.span.start.y, status.span.start.m - 1, status.span.start.d).getTime()} />}
      </FeatureHero>

      {todayRow ? <TodayCard day={todayRow} tz={tz} now={now} index={1} /> : null}
      {during ? <KhatmCard day={status.day} isha={todayRow?.isha ?? null} tz={tz} index={2} /> : null}

      <Animated.View entering={enter(3)} style={{ marginHorizontal: gutter }}>
        <Label>{t({ en: 'Start of Ramadan', bn: 'রমজান শুরু', ar: 'بداية رمضان' })}</Label>
        <Segmented
          value={String(shift) as '0' | '1'}
          options={[
            { value: '0', label: t({ en: 'Saudi (Umm al-Qura)', bn: 'সৌদি (উম্মুল কুরা)', ar: 'أم القرى (السعودية)' }) },
            { value: '1', label: t({ en: 'A day later (moon sighting)', bn: 'একদিন পরে (চাঁদ দেখা)', ar: 'بعد يوم (رؤية الهلال)' }) },
          ]}
          onChange={(v) => setShift(v === '1' ? 1 : 0)}
        />
        <Txt variant="caption" tone="muted" style={{ marginTop: space.sm }}>
          {t({ en: 'Most South Asian countries start a day after Saudi Arabia. Follow your national moon-sighting announcement.', bn: 'দক্ষিণ এশিয়ার বেশিরভাগ দেশে সৌদি আরবের একদিন পরে রমজান শুরু হয়। আপনার দেশের চাঁদ দেখার ঘোষণা অনুসরণ করুন।', ar: 'تبدأ معظم دول جنوب آسيا بعد السعودية بيوم. اتبع إعلان رؤية الهلال في بلدك.' })}
        </Txt>
      </Animated.View>

      <RamadanAlarms index={4} />

      <SectionHeader title={t({ en: 'Duas for Ramadan', bn: 'রমজানের দোয়া', ar: 'أدعية رمضان' })} style={{ marginTop: space.lg, marginBottom: 0 }} />
      <DuaCards day={during ? status.day : 0} index={5} />

      <SectionHeader title={t({ en: 'Timetable', bn: 'সময়সূচি', ar: 'الجدول' })} style={{ marginTop: space.lg, marginBottom: 0 }} />
      <Timetable days={days} today={today} tz={tz} />
      <Txt variant="caption" tone="muted" style={{ marginHorizontal: gutter + 2 }}>
        {t({ en: 'Suhoor ends at Fajr and iftar is at Maghrib, calculated for your saved city and method (Prayer tab → settings). Dates are expected; confirm with your local announcement.', bn: 'সেহরির শেষ সময় ফজর এবং ইফতার মাগরিবে — আপনার সংরক্ষিত শহর ও পদ্ধতি অনুযায়ী হিসাব (নামাজ ট্যাব → সেটিংস)। তারিখ সম্ভাব্য; স্থানীয় ঘোষণা দেখে নিশ্চিত হোন।', ar: 'ينتهي السحور عند الفجر والإفطار عند المغرب، بحسب مدينتك وطريقة الحساب المحفوظتين. التواريخ متوقعة، فتأكد من الإعلان المحلي.' })}
      </Txt>
    </Animated.ScrollView>
  )
}

/** live "hh:mm:ss" to the next suhoor/iftar; during the day also how far through the fast we are */
function FastCountdown({ to, start }: { to: number; start: number | null }) {
  const { t, n } = useI18n()
  const live = useNow(1000)
  const left = Math.max(0, to - live)
  const frac = start != null ? fastProgress(start, to, live) : null
  const text = n(fmtCountdown(left))
  return (
    <View style={{ marginTop: space.sm, gap: space.sm }} accessible accessibilityRole="timer" accessibilityLabel={text} accessibilityValue={frac != null ? { min: 0, max: 100, now: Math.round(frac * 100) } : undefined}>
      <Txt script="display" weight="bold" color="#ffffff" style={{ fontSize: 44, lineHeight: 52, fontVariant: ['tabular-nums'] }}>
        {text}
      </Txt>
      {frac != null ? <Bar frac={frac} label={t({ en: 'of today’s fast', bn: 'আজকের রোজা', ar: 'من صيام اليوم' })} /> : null}
    </View>
  )
}

function Bar({ frac, label }: { frac: number; label: string }) {
  const { n } = useI18n()
  const reduced = useReducedMotion()
  const w = useSharedValue(frac)
  useEffect(() => {
    w.value = reduced ? frac : withSpring(frac, spring.soft)
  }, [frac, reduced, w])
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, w.value) }] }))
  return (
    <View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
        <Animated.View style={[{ height: 6, backgroundColor: '#f6dc90', transformOrigin: 'left' }, fill]} />
      </View>
      <Txt variant="micro" color="rgba(255,255,255,0.75)" style={{ marginTop: 4, letterSpacing: 0 }}>
        {`${n(Math.round(frac * 100))}% ${label}`}
      </Txt>
    </View>
  )
}

/** days / hours / minutes / seconds to the start of the next Ramadan */
function StartCountdown({ to }: { to: number }) {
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

function TodayCard({ day, tz, now, index }: { day: RamadanDay; tz: string | null; now: number; index: number }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const cell = (label: string, at: number, done: boolean) => (
    <View style={{ flex: 1, opacity: done ? 0.55 : 1 }}>
      <Txt variant="micro" weight="bold" tone="gold" style={{ textTransform: lang === 'en' ? 'uppercase' : 'none' }}>
        {label}
      </Txt>
      <Txt variant="heading" weight="bold" style={{ fontVariant: ['tabular-nums'], marginTop: 2 }}>
        {fmtClock(at, tz, lang)}
      </Txt>
    </View>
  )
  const suhoor = t({ en: 'Suhoor ends', bn: 'সেহরির শেষ', ar: 'نهاية السحور' })
  const iftar = t({ en: 'Iftar', bn: 'ইফতার', ar: 'الإفطار' })
  return (
    <Animated.View entering={enter(index)} accessible accessibilityLabel={`${suhoor} ${fmtClock(day.fajr, tz, lang)}, ${iftar} ${fmtClock(day.maghrib, tz, lang)}`} style={{ marginHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.goldSoft }}>
      {cell(suhoor, day.fajr, now > day.fajr)}
      <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.border }} />
      {cell(iftar, day.maghrib, now > day.maghrib)}
    </Animated.View>
  )
}

/** Taraweeh follows Isha; one juz a day finishes the Quran in Ramadan */
function KhatmCard({ day, isha, tz, index }: { day: number; isha: number | null; tz: string | null; index: number }) {
  const { t, lang, n } = useI18n()
  const juz = khatmJuz(day)
  return (
    <Animated.View entering={enter(index)} style={{ marginHorizontal: gutter }}>
      <Card pad={space.lg} style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name="khatam" size={40} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading" weight="bold">
              {t({ en: 'Taraweeh & khatm', bn: 'তারাবীহ ও খতম', ar: 'التراويح والختم' })}
            </Txt>
            <Txt variant="caption" tone="muted">
              {isha ? t({ en: `Taraweeh follows Isha (${fmtClock(isha, tz, lang)}).`, bn: `এশার (${fmtClock(isha, tz, lang)}) পর তারাবীহ।`, ar: `التراويح بعد العشاء (${fmtClock(isha, tz, lang)}).` }) : ''}
            </Txt>
          </View>
        </View>
        <Txt variant="callout">
          {t({ en: `One juz a day completes the Quran in Ramadan. Today’s portion: Juz ${juz}.`, bn: `প্রতিদিন এক পারা পড়লে রমজানে কুরআন খতম হয়। আজকের অংশ: পারা ${n(juz)}।`, ar: `قراءة جزء كل يوم تختم القرآن في رمضان. ورد اليوم: الجزء ${n(juz)}.` })}
        </Txt>
        <Button size="sm" kind="secondary" icon="chevron.right" label={t({ en: `Read Juz ${juz}`, bn: `পারা ${n(juz)} পড়ুন`, ar: `اقرأ الجزء ${n(juz)}` })} onPress={() => router.push(`/juz/${juz}`)} style={{ alignSelf: 'flex-start' }} />
      </Card>
    </Animated.View>
  )
}

function DuaCards({ day, index }: { day: number; index: number }) {
  const { t, lang } = useI18n()
  const iftar = duaBySlug('dua-for-breaking-fast-iftar')
  const qadr = duaBySlug('dua-laylatul-qadr')
  const pick = (m?: { en: string; bn: string }) => (m ? (lang === 'bn' ? m.bn : m.en) : '')
  return (
    <View style={{ paddingHorizontal: gutter, gap: space.md }}>
      <Animated.View entering={enter(index)}>
        <Card pad={space.lg} style={{ gap: space.sm }}>
          <Pill icon="sun" tone="gold" label={t({ en: 'Suhoor', bn: 'সেহরি', ar: 'السحور' })} />
          <ArabicText size={24} center>
            {SUHOOR_HADITH.ar}
          </ArabicText>
          {lang !== 'ar' ? <Txt variant="callout">{lang === 'bn' ? SUHOOR_HADITH.bn : SUHOOR_HADITH.en}</Txt> : null}
          <Txt variant="caption" tone="muted">
            {t({ en: 'The intention (niyyah) for fasting is made in the heart; no particular wording is reported from the Prophet ﷺ.', bn: 'রোজার নিয়ত অন্তরে করা হয়; নবী ﷺ থেকে নির্দিষ্ট কোনো শব্দ বর্ণিত নেই।', ar: 'النية محلّها القلب، ولم يُنقل لفظ معيّن عن النبي ﷺ.' })}
          </Txt>
          <Txt variant="micro" weight="bold" tone="gold" style={{ letterSpacing: 0.2 }}>
            {SUHOOR_HADITH.ref}
          </Txt>
        </Card>
      </Animated.View>
      {iftar?.ar ? (
        <Animated.View entering={enter(index + 1)}>
          <Card pad={space.lg} style={{ gap: space.sm }}>
            <Pill icon="moon" tone="gold" label={t({ en: 'Iftar dua', bn: 'ইফতারের দোয়া', ar: 'دعاء الإفطار' })} />
            <ArabicText size={24} center>
              {iftar.ar}
            </ArabicText>
            {lang !== 'ar' ? (
              <>
                {iftar.tl ? (
                  <Txt variant="caption" tone="muted" style={{ fontStyle: 'italic' }}>
                    {iftar.tl}
                  </Txt>
                ) : null}
                <Txt variant="callout">{pick(iftar.meaning)}</Txt>
              </>
            ) : null}
            <Txt variant="caption" tone="muted">
              {t({ en: 'Said after the first sip or bite at iftar.', bn: 'ইফতারের প্রথম চুমুক বা লোকমার পর পড়া হয়।', ar: 'يُقال بعد أول شربة أو لقمة عند الإفطار.' })}
            </Txt>
            <Txt variant="micro" weight="bold" tone="gold" style={{ letterSpacing: 0.2 }}>
              {iftar.source}
            </Txt>
          </Card>
        </Animated.View>
      ) : null}
      {qadr?.ar && day >= 20 ? (
        <Animated.View entering={enter(index + 2)}>
          <Card pad={space.lg} style={{ gap: space.sm }}>
            <Pill icon="sparkle" tone="gold" label={t({ en: 'Last ten nights', bn: 'শেষ দশ রাত', ar: 'العشر الأواخر' })} />
            <ArabicText size={24} center>
              {qadr.ar}
            </ArabicText>
            {lang !== 'ar' ? <Txt variant="callout">{pick(qadr.meaning)}</Txt> : null}
            <Txt variant="micro" weight="bold" tone="gold" style={{ letterSpacing: 0.2 }}>
              {qadr.source}
            </Txt>
          </Card>
        </Animated.View>
      ) : null}
    </View>
  )
}

const Row = memo(function Row({ d, state, tz }: { d: RamadanDay; state: 'past' | 'today' | 'future'; tz: string | null }) {
  const { c } = useTheme()
  const { lang, n, t } = useI18n()
  const label = fmtYmd(d.date, lang, { weekday: 'short', day: 'numeric', month: 'short' })
  const isToday = state === 'today'
  return (
    <View accessible accessibilityLabel={`${t({ en: 'Day', bn: 'দিন', ar: 'اليوم' })} ${n(d.n)}, ${label}. ${t({ en: 'Suhoor ends', bn: 'সেহরির শেষ', ar: 'نهاية السحور' })} ${fmtClock(d.fajr, tz, lang)}. ${t({ en: 'Iftar', bn: 'ইফতার', ar: 'الإفطار' })} ${fmtClock(d.maghrib, tz, lang)}`} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm + 2, paddingHorizontal: space.md, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: isToday ? c.accent : 'transparent', opacity: state === 'past' ? 0.5 : 1 }}>
      <Txt variant="callout" weight="bold" tone={isToday ? 'primary' : 'muted'} style={{ width: 28, fontVariant: ['tabular-nums'] }}>
        {n(d.n)}
      </Txt>
      <Txt variant="caption" weight={isToday ? 'bold' : 'medium'} style={{ flex: 1.2 }}>
        {label}
      </Txt>
      <Txt variant="callout" weight={isToday ? 'bold' : 'medium'} style={{ flex: 1, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
        {fmtClock(d.fajr, tz, lang)}
      </Txt>
      <Txt variant="callout" weight={isToday ? 'bold' : 'medium'} style={{ flex: 1, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
        {fmtClock(d.maghrib, tz, lang)}
      </Txt>
    </View>
  )
})

function Timetable({ days, today, tz }: { days: RamadanDay[]; today: Ymd; tz: string | null }) {
  const { t } = useI18n()
  return (
    <Card pad={space.sm} style={{ marginHorizontal: gutter }}>
      <View style={{ flexDirection: 'row', paddingHorizontal: space.md, paddingVertical: space.sm }}>
        <View style={{ width: 28 }} />
        <View style={{ flex: 1.2 }} />
        <Txt variant="micro" weight="bold" tone="muted" style={{ flex: 1, textAlign: 'right', letterSpacing: 0 }}>
          {t({ en: 'SUHOOR ENDS', bn: 'সেহরি শেষ', ar: 'السحور' })}
        </Txt>
        <Txt variant="micro" weight="bold" tone="muted" style={{ flex: 1, textAlign: 'right', letterSpacing: 0 }}>
          {t({ en: 'IFTAR', bn: 'ইফতার', ar: 'الإفطار' })}
        </Txt>
      </View>
      {days.map((d) => {
        const diff = daysUntil(today, d.date)
        return <Row key={d.n} d={d} tz={tz} state={diff < 0 ? 'past' : diff === 0 ? 'today' : 'future'} />
      })}
    </Card>
  )
}
