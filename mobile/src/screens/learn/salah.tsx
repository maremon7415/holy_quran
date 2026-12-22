import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { salahMistakes, salahSteps, prayerRows, rakahKindLabel, recitationById, type RakahCell } from '@shared/data/learn/salah'
import { Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { StepModeButton } from '../guide/step-button'
import { FeatureHero, Pill, enter } from '../more/kit'
import { DifferNote, Disclosure, QuranRefs, RecitationCard, ScholarNote, SectionTitle, SourceLine, TimelineStep } from './kit'

export function SalahScreen() {
  const { t, n } = useI18n()
  return (
    <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      <FeatureHero icon="mosque" eyebrow={t({ en: `${salahSteps.length} steps · 5 prayers`, bn: `${n(salahSteps.length)} ধাপ · ৫ ওয়াক্ত`, ar: `${salahSteps.length} خطوة` })} title={t({ en: 'How to pray, step by step', bn: 'ধাপে ধাপে নামাজ', ar: 'كيف تصلي خطوة بخطوة' })} subtitle={t({ en: 'Every recitation with Arabic, Bangla pronunciation and meaning.', bn: 'প্রতিটি পাঠ আরবি, বাংলা উচ্চারণ ও অর্থসহ।', ar: 'كل تلاوة بالعربية والنطق والمعنى.' })}>
        <StepModeButton of="learn-salah" />
      </FeatureHero>
      <View style={{ paddingHorizontal: gutter }}>
        <SectionTitle>{t({ en: 'Rak‘ahs of each prayer', bn: 'প্রতি ওয়াক্তের রাকআত', ar: 'ركعات كل صلاة' })}</SectionTitle>
        <View style={{ gap: space.sm }}>
          {prayerRows.map((p, i) => (
            <Animated.View key={p.id} entering={enter(i, 30)}>
              <PrayerRowCard row={p} />
            </Animated.View>
          ))}
        </View>
        <Legend />

        <SectionTitle>{t({ en: 'Step by step', bn: 'ধাপে ধাপে', ar: 'خطوة بخطوة' })}</SectionTitle>
        {salahSteps.map((s, i) => (
          <TimelineStep key={s.id} index={i} last={i === salahSteps.length - 1}>
            <Txt variant="subheading" weight="bold" accessibilityRole="header">
              {t(s.title)}
            </Txt>
            <Txt variant="callout" script={undefined}>
              {t(s.body)}
            </Txt>
            {s.recite?.map((id) => {
              const r = recitationById(id)
              return r ? <RecitationCard key={id} r={r} /> : null
            })}
            {s.quran?.length ? <QuranRefs refs={s.quran} /> : null}
            {s.recite?.length ? <SourceLine hadith={s.recite.flatMap((id) => recitationById(id)?.hadith ?? [])} dua={[...new Set(s.recite.map((id) => recitationById(id)?.dua).filter(Boolean) as string[]), ...(s.dua ?? [])]} /> : s.dua?.length ? <SourceLine dua={s.dua} /> : null}
            {s.note ? <DifferNote>{t(s.note)}</DifferNote> : null}
          </TimelineStep>
        ))}

        <SectionTitle>{t({ en: 'Common mistakes', bn: 'সাধারণ ভুল', ar: 'أخطاء شائعة' })}</SectionTitle>
        <View style={{ gap: space.sm }}>
          {salahMistakes.map((m, i) => (
            <Disclosure key={i} title={t(m.title)}>
              <Txt variant="callout">{t(m.body)}</Txt>
            </Disclosure>
          ))}
        </View>
        <View style={{ marginTop: space.xl }}>
          <ScholarNote />
        </View>
      </View>
    </Animated.ScrollView>
  )
}

function useKind() {
  const { c } = useTheme()
  return {
    fard: { bg: c.primary, fg: c.primaryForeground },
    wajib: { bg: c.gold, fg: c.background },
    sunnah: { bg: c.accent, fg: c.accentForeground },
    'sunnah-gm': { bg: c.secondary, fg: c.mutedForeground },
    nafl: { bg: 'transparent', fg: c.mutedForeground },
  } as const
}

function Cell({ cell }: { cell?: RakahCell }) {
  const k = useKind()
  const { c } = useTheme()
  const { n } = useI18n()
  if (!cell) return <View style={{ flex: 1 }} />
  const s = k[cell.kind]
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 40, borderRadius: radius.md, backgroundColor: s.bg, borderWidth: cell.kind === 'nafl' ? 1 : 0, borderColor: c.border, borderStyle: 'dashed' }}>
      <Txt variant="callout" weight="heavy" color={s.fg}>
        {n(cell.n)}
      </Txt>
    </View>
  )
}

function PrayerRowCard({ row }: { row: (typeof prayerRows)[number] }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <View style={{ padding: space.md + 2, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm, borderCurve: 'continuous' }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md }}>
        <Txt variant="subheading" weight="bold">
          {t(row.name)}
        </Txt>
        <Txt variant="micro" tone="muted" numberOfLines={1} style={{ flexShrink: 1, letterSpacing: 0 }}>
          {t(row.time)}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: space.xs + 2 }}>
        <Cell cell={row.before} />
        <Cell cell={row.fard} />
        <Cell cell={row.after} />
        {row.witr ? <Cell cell={row.witr} /> : null}
      </View>
      {row.note ? (
        <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
          {t(row.note)}
        </Txt>
      ) : null}
    </View>
  )
}

function Legend() {
  const k = useKind()
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md }}>
      {(Object.keys(rakahKindLabel) as (keyof typeof rakahKindLabel)[]).map((kind) => (
        <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: k[kind].bg, borderWidth: kind === 'nafl' ? 1 : 0, borderColor: c.border }} />
          <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
            {t(rakahKindLabel[kind])}
          </Txt>
        </View>
      ))}
      <Pill label={t({ en: 'Order: before · fard · after · witr', bn: 'ক্রম: আগে · ফরজ · পরে · বিতর', ar: 'الترتيب: قبل · فرض · بعد · وتر' })} tone="muted" />
    </View>
  )
}
