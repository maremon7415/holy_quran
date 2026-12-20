import { useMemo, useState } from 'react'
import { TextInput, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { hijriOf } from '@shared/lib/places/hijri'
import { Card, Chip, Txt, inputText } from '@/components/ui'
import { Segmented } from '../_shared/segmented'
import { FeatureHero, enter } from '../more/kit'
import { fmtYmd, hijriMonthName } from '../prayer/format'
import { todayYmd } from '@/features/prayer/use-prayer'
import { G_MAX, G_MIN, H_MAX, H_MIN, hijriMonthLength, parseDigits, toGregorian, toHijri } from '@/features/events/logic'
import { useI18n, uiFont } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'

type Dir = 'g2h' | 'h2g'

function Field({ label, value, onChange, placeholder, flex, maxLength }: { label: string; value: string; onChange: (s: string) => void; placeholder: string; flex: number; maxLength: number }) {
  const { c } = useTheme()
  const { lang } = useI18n()
  const focus = useSharedValue(0)
  const ring = useAnimatedStyle(() => ({ borderColor: focus.value ? c.primary : c.border }))
  return (
    <View style={{ flex, gap: 4 }}>
      <Txt variant="caption" tone="muted" weight="semi">
        {label}
      </Txt>
      <Animated.View style={[{ height: 50, borderRadius: radius.lg, backgroundColor: c.background, borderWidth: 1.5, paddingHorizontal: space.md, justifyContent: 'center' }, ring]}>
        <TextInput
          value={value}
          onChangeText={(s) => onChange(s.replace(/[^0-9০-৯٠-٩]/g, ''))}
          keyboardType="number-pad"
          maxLength={maxLength}
          placeholder={placeholder}
          placeholderTextColor={c.mutedForeground}
          selectionColor={c.primary}
          accessibilityLabel={label}
          onFocus={() => (focus.value = withSpring(1, spring.snappy))}
          onBlur={() => (focus.value = withSpring(0, spring.snappy))}
          style={[{ fontFamily: uiFont(lang, 'semi'), fontSize: 18, color: c.foreground, paddingVertical: 0, fontVariant: ['tabular-nums'] }, inputText]}
        />
      </Animated.View>
    </View>
  )
}

/** Gregorian ⇄ Hijri (Umm al-Qura) converter. Fields keep what you type; the result updates live. */
export function HijriConverterScreen() {
  const tabInset = useTabBarInset(48)
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const tz = usePrayerPrefs((s) => s.tz)
  const now = useNow(60_000)
  const today = todayYmd(now, tz)
  const todayH = hijriOf(today)
  const [dir, setDir] = useState<Dir>('g2h')
  const [f, setF] = useState({ d: String(today.d), m: String(today.m), y: String(today.y) })
  const set = (k: 'd' | 'm' | 'y') => (s: string) => setF((p) => ({ ...p, [k]: s }))
  const flip = (to: Dir) => {
    if (to === dir) return
    const src = result.ok ? result.value : null
    setDir(to)
    if (src) setF({ d: String(src.d), m: String(src.m), y: String(src.y) })
  }
  const fillToday = () => setF(dir === 'g2h' ? { d: String(today.d), m: String(today.m), y: String(today.y) } : { d: String(todayH.d), m: String(todayH.m), y: String(todayH.y) })

  const parsed = { d: parseDigits(f.d), m: parseDigits(f.m), y: parseDigits(f.y) }
  const result = useMemo(() => (dir === 'g2h' ? toHijri(parsed) : toGregorian(parsed)), [dir, parsed.d, parsed.m, parsed.y]) // eslint-disable-line react-hooks/exhaustive-deps
  const monthHint = dir === 'h2g' && parsed.m && parsed.m >= 1 && parsed.m <= 12 ? hijriMonthName(lang, parsed.m) : dir === 'g2h' && parsed.m && parsed.m >= 1 && parsed.m <= 12 ? fmtYmd({ y: 2000, m: parsed.m, d: 1 }, lang, { month: 'long' }) : ''
  const len = dir === 'h2g' && parsed.y && parsed.m ? hijriMonthLength(parsed.y, parsed.m) : null

  let headline = ''
  let sub = ''
  if (result.ok) {
    if (dir === 'g2h') {
      const h = result.value as { y: number; m: number; d: number }
      headline = `${n(h.d)} ${hijriMonthName(lang, h.m)} ${n(h.y)}`
      sub = lang === 'bn' ? 'হিজরি' : lang === 'ar' ? 'هـ' : 'AH'
    } else {
      const g = result.value as { y: number; m: number; d: number }
      headline = fmtYmd(g, lang, { day: 'numeric', month: 'long', year: 'numeric' })
      sub = fmtYmd(g, lang, { weekday: 'long' })
    }
  }
  const error =
    result.ok || result.reason === 'incomplete'
      ? null
      : result.reason === 'range'
        ? dir === 'g2h'
          ? t({ en: `Supported years: ${G_MIN}–${G_MAX}.`, bn: `সমর্থিত সাল: ${n(G_MIN)}–${n(G_MAX)}।`, ar: `السنوات المدعومة: ${n(G_MIN)}–${n(G_MAX)}.` })
          : t({ en: `Supported Hijri years: ${H_MIN}–${H_MAX}.`, bn: `সমর্থিত হিজরি সাল: ${n(H_MIN)}–${n(H_MAX)}।`, ar: `السنوات الهجرية المدعومة: ${n(H_MIN)}–${n(H_MAX)}.` })
        : dir === 'h2g' && len === 29 && parsed.d === 30
          ? t({ en: 'This Hijri month has only 29 days.', bn: 'এই হিজরি মাসে মাত্র ২৯ দিন।', ar: 'هذا الشهر الهجري 29 يومًا فقط.' })
          : t({ en: 'That date does not exist. Check the day and month.', bn: 'এই তারিখটি নেই। দিন ও মাস দেখুন।', ar: 'هذا التاريخ غير موجود. تحقق من اليوم والشهر.' })

  return (
    <Animated.ScrollView style={{ flex: 1 }} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: tabInset }} showsVerticalScrollIndicator={false}>
      <FeatureHero
        icon="calendar"
        arabic="التقويم الهجري"
        eyebrow={t({ en: 'Umm al-Qura calendar', bn: 'উম্মুল কুরা ক্যালেন্ডার', ar: 'تقويم أم القرى' })}
        title={t({ en: 'Hijri date converter', bn: 'হিজরি তারিখ কনভার্টার', ar: 'محوّل التاريخ الهجري' })}
        subtitle={t({ en: `Today is ${n(todayH.d)} ${hijriMonthName('en', todayH.m)} ${n(todayH.y)} AH`, bn: `আজ ${n(todayH.d)} ${hijriMonthName('bn', todayH.m)} ${n(todayH.y)} হিজরি`, ar: `اليوم ${n(todayH.d)} ${hijriMonthName('ar', todayH.m)} ${n(todayH.y)} هـ` })}
      />
      <View style={{ paddingHorizontal: gutter, marginTop: space.lg, gap: space.lg }}>
        <Animated.View entering={enter(1)}>
          <Segmented<Dir> value={dir} onChange={flip} options={[{ value: 'g2h', label: t({ en: 'Gregorian → Hijri', bn: 'ইংরেজি → হিজরি', ar: 'ميلادي ← هجري' }) }, { value: 'h2g', label: t({ en: 'Hijri → Gregorian', bn: 'হিজরি → ইংরেজি', ar: 'هجري ← ميلادي' }) }]} />
        </Animated.View>

        <Animated.View entering={enter(2)}>
          <Card pad={space.lg} style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Field flex={1} maxLength={2} value={f.d} onChange={set('d')} placeholder={n(1)} label={t({ en: 'Day', bn: 'দিন', ar: 'اليوم' })} />
              <Field flex={1} maxLength={2} value={f.m} onChange={set('m')} placeholder={n(1)} label={t({ en: 'Month', bn: 'মাস', ar: 'الشهر' })} />
              <Field flex={1.6} maxLength={4} value={f.y} onChange={set('y')} placeholder={n(dir === 'g2h' ? today.y : todayH.y)} label={t({ en: 'Year', bn: 'সাল', ar: 'السنة' })} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
              <Txt variant="caption" tone="muted" style={{ flex: 1 }}>
                {monthHint}
                {len ? `${monthHint ? ' · ' : ''}${t({ en: `${len} days`, bn: `${n(len)} দিন`, ar: `${n(len)} يومًا` })}` : ''}
              </Txt>
              <Chip label={t({ en: 'Today', bn: 'আজ', ar: 'اليوم' })} onPress={fillToday} />
            </View>
          </Card>
        </Animated.View>

        <Animated.View entering={enter(3)}>
          <Card variant={result.ok ? 'gold' : 'plain'} pad={space.xl} style={{ gap: space.xs, minHeight: 112, justifyContent: 'center' }}>
            {result.ok ? (
              <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${headline}. ${sub}`}>
                <Txt variant="micro" weight="bold" tone="gold" style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
                  {dir === 'g2h' ? t({ en: 'Hijri date', bn: 'হিজরি তারিখ', ar: 'التاريخ الهجري' }) : t({ en: 'Gregorian date', bn: 'ইংরেজি তারিখ', ar: 'التاريخ الميلادي' })}
                </Txt>
                <Txt variant="title" script="display" weight="bold" style={{ marginTop: space.xs }}>
                  {headline}
                </Txt>
                <Txt variant="callout" tone="muted">
                  {sub}
                </Txt>
              </View>
            ) : error ? (
              <Txt variant="callout" tone="danger" accessibilityLiveRegion="polite">
                {error}
              </Txt>
            ) : (
              <Txt variant="callout" tone="muted">
                {t({ en: 'Enter a day, month and year to convert.', bn: 'রূপান্তরের জন্য দিন, মাস ও সাল লিখুন।', ar: 'أدخل اليوم والشهر والسنة للتحويل.' })}
              </Txt>
            )}
          </Card>
        </Animated.View>

        <Txt variant="micro" tone="muted" center style={{ color: c.mutedForeground }}>
          {t({ en: 'Umm al-Qura (Saudi) dates. Where months start by local moon sighting, such as Bangladesh, the date is often one day later.', bn: 'উম্মুল কুরা (সৌদি) তারিখ। যেসব দেশে স্থানীয় চাঁদ দেখে মাস শুরু হয়, যেমন বাংলাদেশ, সেখানে তারিখ প্রায়ই একদিন পরে হয়।', ar: 'تواريخ أم القرى (السعودية). حيث يبدأ الشهر برؤية الهلال محليًا كبنغلاديش قد يتأخر التاريخ يومًا.' })}
        </Txt>
      </View>
    </Animated.ScrollView>
  )
}
