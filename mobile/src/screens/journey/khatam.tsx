import { useEffect } from 'react'
import { Alert, Platform, View } from 'react-native'
import { router } from 'expo-router'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useJourney, type KhatamKind } from '@shared/lib/stores/journey'
import { khatamStatus, daysForPagesPerDay } from '@shared/lib/hifz/khatam'
import { pageStart, TOTAL_PAGES } from '@shared/lib/hifz/pages'
import { getChapterLite, surahNamesBn } from '@shared/lib/quran/chapters'
import { Button, Card, Chip, Icon, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'

const PRESETS: { id: string; kind: KhatamKind; days: number; pagesPerDay?: number; label: { en: string; bn: string; ar: string } }[] = [
  { id: 'r', kind: 'ramadan', days: 30, label: { en: 'Ramadan · 30 days', bn: 'রমজান · ৩০ দিন', ar: 'رمضان · ٣٠ يومًا' } },
  { id: 'd60', kind: 'days', days: 60, label: { en: '60 days', bn: '৬০ দিন', ar: '٦٠ يومًا' } },
  { id: 'd90', kind: 'days', days: 90, label: { en: '90 days', bn: '৯০ দিন', ar: '٩٠ يومًا' } },
  { id: 'p5', kind: 'pages', days: daysForPagesPerDay(5), pagesPerDay: 5, label: { en: '5 pages / day', bn: 'দিনে ৫ পৃষ্ঠা', ar: '٥ صفحات يوميًا' } },
  { id: 'd365', kind: 'days', days: 365, label: { en: 'One year', bn: 'এক বছর', ar: 'سنة' } },
]

function Bar({ value }: { value: number }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = reduced ? withTiming(value) : withSpring(value, spring.gentle)
  }, [value, p, reduced])
  // scaleX from the leading edge: no layout per frame
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: (-(1 - p.value) * 100) / 2 + '%' as never }, { scaleX: Math.max(0.001, p.value) }] }))
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: c.muted, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: c.primary }, a]} />
    </View>
  )
}

export function KhatamCard() {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const khatams = useJourney((s) => s.khatams)
  const activeId = useJourney((s) => s.activeId)
  const create = useJourney((s) => s.create)
  const setDonePage = useJourney((s) => s.setDonePage)
  const archive = useJourney((s) => s.archive)
  const k = khatams.find((x) => x.id === activeId && !x.archived)

  if (!k) {
    return (
      <Card variant="gold" style={{ marginHorizontal: gutter }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name="khatam" size={44} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading" weight="bold">
              {t({ en: 'Plan your Khatam', bn: 'খতমের পরিকল্পনা করুন', ar: 'خطّط لختمتك' })}
            </Txt>
            <Txt variant="caption" tone="muted">
              {t({ en: 'Finish the whole Quran at a pace that fits your life.', bn: 'আপনার জীবনের সাথে মানানসই গতিতে পুরো কুরআন শেষ করুন।', ar: 'اختم القرآن كاملًا بوتيرة تناسب حياتك.' })}
            </Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.lg }}>
          {PRESETS.map((p) => (
            <Chip
              key={p.id}
              label={t(p.label)}
              onPress={() => {
                create({ kind: p.kind, days: p.days, pagesPerDay: p.pagesPerDay })
                haptic.success()
              }}
            />
          ))}
        </View>
      </Card>
    )
  }

  const st = khatamStatus(k)
  const sName = (s: number) => (lang === 'bn' ? surahNamesBn[s - 1] : lang === 'ar' ? getChapterLite(s).nameArabic : getChapterLite(s).nameSimple)
  const nextPage = Math.min(TOTAL_PAGES, k.donePage + 1)
  const [ps, pa] = pageStart(nextPage)
  const read = () => router.push({ pathname: '/surah/[id]', params: { id: String(ps), ayah: String(pa) } })
  const markDone = () => {
    if (!st.portion) return
    setDonePage(k.id, st.portion.to)
    haptic.success()
  }
  const change = () => {
    const go = () => archive(k.id)
    if (Platform.OS === 'web') return go()
    Alert.alert(t({ en: 'Start a new plan?', bn: 'নতুন পরিকল্পনা শুরু করবেন?', ar: 'بدء خطة جديدة؟' }), t({ en: 'Your current plan will be archived.', bn: 'বর্তমান পরিকল্পনাটি আর্কাইভ হবে।', ar: 'ستتم أرشفة خطتك الحالية.' }), [
      { text: t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }), style: 'cancel' },
      { text: t({ en: 'Archive', bn: 'আর্কাইভ', ar: 'أرشفة' }), style: 'destructive', onPress: go },
    ])
  }
  return (
    <Card style={{ marginHorizontal: gutter }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="khatam" size={40} />
        <View style={{ flex: 1 }}>
          <Txt variant="subheading" weight="bold">
            {st.finished ? t({ en: 'Khatam complete, mā shāʾ Allāh!', bn: 'খতম সম্পূর্ণ, মাশাআল্লাহ!', ar: 'تمّت الختمة، ما شاء الله!' }) : t({ en: `Day ${st.dayIndex + 1} of ${k.days}`, bn: `${n(k.days)} দিনের ${n(st.dayIndex + 1)} তম দিন`, ar: `اليوم ${n(st.dayIndex + 1)} من ${n(k.days)}` })}
          </Txt>
          <Txt variant="caption" tone="muted">
            {t({ en: `${k.donePage} of ${TOTAL_PAGES} pages`, bn: `${n(TOTAL_PAGES)} পৃষ্ঠার ${n(k.donePage)}`, ar: `${n(k.donePage)} من ${n(TOTAL_PAGES)} صفحة` })}
          </Txt>
        </View>
        <Txt variant="title" script="display" weight="bold" color={c.primary} style={{ fontVariant: ['tabular-nums'] }}>
          {n(st.percent)}%
        </Txt>
      </View>
      <View style={{ marginTop: space.md }}>
        <Bar value={k.donePage / TOTAL_PAGES} />
      </View>
      {st.portion ? (
        <View style={{ marginTop: space.lg, backgroundColor: c.accent, borderRadius: radius.lg, padding: space.md, borderCurve: 'continuous' }}>
          <Txt variant="micro" weight="bold" tone="primary" style={{ textTransform: 'uppercase' }}>
            {t({ en: "Today's portion", bn: 'আজকের অংশ', ar: 'ورد اليوم' })}
          </Txt>
          <Txt variant="subheading" weight="bold" style={{ marginTop: 2 }}>
            {t({ en: `Pages ${st.portion.from}–${st.portion.to}`, bn: `পৃষ্ঠা ${n(st.portion.from)}–${n(st.portion.to)}`, ar: `الصفحات ${n(st.portion.from)}–${n(st.portion.to)}` })}
          </Txt>
          <Txt variant="caption" tone="muted">
            {t({ en: `Starts at ${sName(ps)} · ayah ${pa}`, bn: `শুরু ${sName(ps)} · আয়াত ${n(pa)}`, ar: `يبدأ من ${sName(ps)} · آية ${n(pa)}` })}
            {st.behindPages > 0 ? ` · ${t({ en: `${st.behindPages} pages behind`, bn: `${n(st.behindPages)} পৃষ্ঠা পিছনে`, ar: `متأخر ${n(st.behindPages)} صفحة` })}` : ''}
          </Txt>
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
            <Button label={t({ en: 'Read now', bn: 'এখনই পড়ুন', ar: 'اقرأ الآن' })} size="sm" icon="book" onPress={read} />
            <Button label={t({ en: 'Mark done', bn: 'সম্পন্ন', ar: 'تم' })} size="sm" kind="secondary" icon="check" haptics={false} onPress={markDone} />
          </View>
        </View>
      ) : (
        <Txt variant="callout" tone="primary" weight="semi" style={{ marginTop: space.md }}>
          {st.finished ? '' : t({ en: "Today's portion is done. Ahead of plan, keep going if you like.", bn: 'আজকের অংশ শেষ। চাইলে এগিয়ে যান।', ar: 'أتممت ورد اليوم. يمكنك المتابعة.' })}
        </Txt>
      )}
      <View style={{ alignItems: 'flex-start', marginTop: space.sm }}>
        <Button label={st.finished ? t({ en: 'Start a new Khatam', bn: 'নতুন খতম শুরু', ar: 'ختمة جديدة' }) : t({ en: 'Change plan', bn: 'পরিকল্পনা বদলান', ar: 'تغيير الخطة' })} kind="ghost" size="sm" onPress={change} />
      </View>
    </Card>
  )
}
