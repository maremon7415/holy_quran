import { memo, useMemo, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { useAppStore, type SurahProgress } from '@shared/lib/store'
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { Glyph, PressableScale, StateView, Txt } from '@/components/ui'
import { Segmented } from '../_shared/segmented'
import { AnimatedBar } from '../_shared/glass-controls'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

type Filter = 'all' | 'progress' | 'done'

const Row = memo(function Row({ id, p }: { id: number; p?: SurahProgress }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const ch = chapters[id - 1]
  const pct = p ? (p.completed ? 1 : p.totalAyahs ? Math.min(1, p.versesRead / p.totalAyahs) : 0) : 0
  const name = lang === 'bn' ? surahNamesBn[id - 1] : lang === 'ar' ? ch.nameArabic : ch.nameSimple
  return (
    <PressableScale haptics="select" scaleTo={0.985} accessibilityLabel={`${name}, ${Math.round(pct * 100)}%`} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(id), ayah: String(p?.lastAyahRead || 1) } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginHorizontal: gutter, marginBottom: space.sm, padding: space.md, backgroundColor: c.card, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: p?.completed ? c.primary : c.accent, alignItems: 'center', justifyContent: 'center' }}>
        {p?.completed ? <Glyph name="check" size={16} color={c.primaryForeground} weight="bold" /> : (
          <Txt variant="caption" weight="bold" tone="accent" style={{ fontVariant: ['tabular-nums'] }}>
            {n(id)}
          </Txt>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="callout" weight="bold" numberOfLines={1}>
          {name}
        </Txt>
        <AnimatedBar value={pct} height={4} color={p?.completed ? c.gold : c.primary} track={c.muted} style={{ marginTop: 6 }} />
      </View>
      <Txt variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'], minWidth: 56, textAlign: 'right' }}>
        {pct > 0 ? `${n(Math.round(pct * 100))}%` : `${n(ch.versesCount)} ${t({ en: 'ayahs', bn: 'আয়াত', ar: 'آية' })}`}
      </Txt>
    </PressableScale>
  )
})

export function SurahProgressScreen() {
  const tabInset = useTabBarInset(60)
  const { t } = useI18n()
  const progress = useAppStore((s) => s.readingProgress)
  const [f, setF] = useState<Filter>('all')
  const ids = useMemo(() => chapters.map((x) => x.id).filter((id) => (f === 'all' ? true : f === 'done' ? progress[id]?.completed : !!progress[id] && !progress[id].completed && progress[id].versesRead > 0)), [f, progress])
  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: gutter, paddingBottom: space.md }}>
        <Segmented<Filter>
          value={f}
          onChange={setF}
          options={[
            { value: 'all', label: t({ en: 'All', bn: 'সব', ar: 'الكل' }) },
            { value: 'progress', label: t({ en: 'In progress', bn: 'চলমান', ar: 'جارية' }) },
            { value: 'done', label: t({ en: 'Completed', bn: 'সম্পন্ন', ar: 'مكتملة' }) },
          ]}
        />
      </View>
      <FlashList
        data={ids}
        keyExtractor={(id) => String(id)}
        renderItem={({ item }) => <Row id={item} p={progress[item]} />}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: tabInset }}
        ListEmptyComponent={<StateView icon="read" title={t({ en: 'Nothing here yet', bn: 'এখনও কিছু নেই', ar: 'لا شيء بعد' })} body={t({ en: 'Read a few ayahs and your progress will appear.', bn: 'কয়েকটি আয়াত পড়লেই অগ্রগতি দেখা যাবে।', ar: 'اقرأ بضع آيات وسيظهر تقدمك.' })} action={t({ en: 'Open the Quran', bn: 'কুরআন খুলুন', ar: 'افتح القرآن' })} onAction={() => router.navigate('/quran')} />}
      />
    </View>
  )
}
