import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { useHifz } from '@shared/lib/stores/hifz'
import { dueCards } from '@shared/lib/hifz/srs'
import { getChapterLite, surahNamesBn } from '@shared/lib/quran/chapters'
import { Card, Icon, PressCard, SectionHeader, Txt, Glyph, LoadingView } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useJourneyData } from '@/features/journey/use-journey-data'
import { useTheme } from '@/theme/theme'
import { gutter, space, spring, stagger } from '@/theme/tokens'
import { AnimatedBar } from '../_shared/glass-controls'
import { useMounted } from './use-mounted'
import { JourneyHero } from './hero'
import { Heatmap } from './heatmap'
import { Totals } from './totals'
import { KhatamCard } from './khatam'
import { TodayReadingCard } from '../plan/today-card'
import { Achievements } from './achievements'
import { WeekCard } from './week'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

const enter = (i: number) => FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness).delay(stagger(i, 55))

function Memorise() {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const cards = useHifz((s) => s.cards)
  const total = Object.keys(cards).length
  const [now] = useState(() => Date.now())
  const due = dueCards(cards, now).length
  return (
    <PressCard onPress={() => router.push('/hifz' as never)} accessibilityLabel={t({ en: 'Memorisation', bn: 'মুখস্থ', ar: 'الحفظ' })} style={{ marginHorizontal: gutter }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="hifz" size={44} />
        <View style={{ flex: 1 }}>
          <Txt variant="subheading" weight="bold">
            {t({ en: 'Hifz studio', bn: 'হিফজ স্টুডিও', ar: 'استوديو الحفظ' })}
          </Txt>
          <Txt variant="caption" tone="muted">
            {total === 0 ? t({ en: 'Start memorising with spaced repetition.', bn: 'স্পেসড রিপিটিশনে মুখস্থ শুরু করুন।', ar: 'ابدأ الحفظ بالتكرار المتباعد.' }) : due > 0 ? t({ en: `${due} ayahs due for review`, bn: `${n(due)}টি আয়াত রিভিউয়ের জন্য প্রস্তুত`, ar: `${n(due)} آية مستحقة للمراجعة` }) : t({ en: `${total} ayahs in memory. All caught up.`, bn: `${n(total)}টি আয়াত স্মৃতিতে। সব রিভিউ শেষ।`, ar: `${n(total)} آية محفوظة. لا مراجعات معلّقة.` })}
          </Txt>
        </View>
        {due > 0 ? (
          <View style={{ minWidth: 28, height: 28, borderRadius: 14, paddingHorizontal: 8, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center' }}>
            <Txt variant="caption" weight="bold" color={c.card}>
              {n(due)}
            </Txt>
          </View>
        ) : null}
        <Glyph name="chevron.right" size={14} color={c.mutedForeground} />
      </View>
    </PressCard>
  )
}

function SurahProgress({ completed }: { completed: number }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const progress = useAppStore((s) => s.readingProgress)
  const recent = Object.entries(progress)
    .filter(([, p]) => p && !p.completed && p.versesRead > 0)
    .sort((a, b) => (b[1].updatedAt ?? '').localeCompare(a[1].updatedAt ?? ''))
    .slice(0, 3)
  return (
    <Card style={{ marginHorizontal: gutter }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Txt variant="title" script="display" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>
          {n(completed)}
          <Txt variant="callout" tone="muted"> / {n(114)} {t({ en: 'surahs', bn: 'সূরা', ar: 'سورة' })}</Txt>
        </Txt>
      </View>
      <AnimatedBar value={completed / 114} height={6} color={c.primary} track={c.muted} delay={250} style={{ marginTop: space.sm }} />
      {recent.map(([k, p]) => {
        const ch = getChapterLite(+k)
        const pct = p.totalAyahs ? Math.min(1, p.versesRead / p.totalAyahs) : 0
        return (
          <PressCard key={k} variant="soft" pad={space.md} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: k, ayah: String(p.lastAyahRead || 1) } })} accessibilityLabel={ch.nameSimple} style={{ marginTop: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ flex: 1 }}>
                <Txt variant="callout" weight="bold" numberOfLines={1}>
                  {lang === 'bn' ? surahNamesBn[+k - 1] : lang === 'ar' ? ch.nameArabic : ch.nameSimple}
                </Txt>
                <AnimatedBar value={pct} height={4} color={c.primary} track={c.border} delay={350} style={{ marginTop: 6 }} />
              </View>
              <Txt variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
                {n(p.versesRead)}/{n(p.totalAyahs ?? ch.versesCount)}
              </Txt>
            </View>
          </PressCard>
        )
      })}
    </Card>
  )
}

export function JourneyScreen() {
  const tabInset = useTabBarInset(140)
  const { t } = useI18n()
  const d = useJourneyData()
  const ready = useMounted()
  if (!ready) return <LoadingView />
  return (
    <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingTop: space.md, paddingBottom: tabInset }} showsVerticalScrollIndicator={false}>
      <Animated.View entering={enter(0)}>
        <JourneyHero today={d.today} goal={d.goal} streak={d.streak} longest={d.longest} />
      </Animated.View>
      <View style={{ marginTop: space.lg }}><TodayReadingCard /></View>
      <Animated.View entering={enter(1)} style={{ marginTop: space.lg }}>
        <Totals totalVerses={d.totalVerses} completed={d.completed.length} bookmarks={d.bookmarks} hifzKnown={d.hifzKnown} khatams={d.khatamsDone} longest={d.longest} />
      </Animated.View>
      <Animated.View entering={enter(2)}>
        <SectionHeader title={t({ en: 'This week', bn: 'এই সপ্তাহ', ar: 'هذا الأسبوع' })} />
        <WeekCard week={d.week} goal={d.goal} graceUsed={d.graceUsed} />
      </Animated.View>
      <Animated.View entering={enter(3)}>
        <SectionHeader title={t({ en: 'Last 12 weeks', bn: 'গত ১২ সপ্তাহ', ar: 'آخر ١٢ أسبوعًا' })} />
        <View style={{ marginHorizontal: gutter }}>
          <Heatmap data={d.activity} />
        </View>
      </Animated.View>
      <Animated.View entering={enter(4)}>
        <SectionHeader title={t({ en: 'Khatam plan', bn: 'খতম পরিকল্পনা', ar: 'خطة الختمة' })} />
        <KhatamCard />
      </Animated.View>
      <Animated.View entering={enter(5)}>
        <SectionHeader title={t({ en: 'Memorisation', bn: 'মুখস্থ', ar: 'الحفظ' })} />
        <Memorise />
      </Animated.View>
      <Animated.View entering={enter(6)}>
        <SectionHeader title={t({ en: 'Achievements', bn: 'অর্জন', ar: 'الإنجازات' })} />
        <Achievements badges={d.badges} />
      </Animated.View>
      <Animated.View entering={enter(7)}>
        <SectionHeader title={t({ en: 'Surah progress', bn: 'সূরার অগ্রগতি', ar: 'تقدم السور' })} action={t({ en: 'See all', bn: 'সব দেখুন', ar: 'عرض الكل' })} onAction={() => router.push('/journey/surahs' as never)} />
        <SurahProgress completed={d.completed.length} />
      </Animated.View>
    </Animated.ScrollView>
  )
}
