import { useDeferredValue, useMemo, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { categoryLabel, filterMasayel, masayelCategories, type Masala } from '@shared/lib/content/masayel'
import { Glyph, Icon, PressableScale, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ChipRow, FeatureHero, Pill, SearchField, StickyBar, enterItem, useStickyOffset } from '../more/kit'
import { categoryIcon, masayel } from './data'

type Row = { kind: 'bar' } | { kind: 'empty' } | { kind: 'item'; m: Masala }

export function MasayelScreen() {
  const { t, n, lang } = useI18n()
  const { c, shadow } = useTheme()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const dq = useDeferredValue(q)
  const offset = useStickyOffset()
  const inset = useTabBarInset(120)
  const cats = useMemo(() => ['All', ...masayelCategories(masayel)], [])
  const rows = useMemo<Row[]>(() => {
    const list = filterMasayel(masayel, dq, cat)
    return [{ kind: 'bar' }, ...(list.length ? list.map((m): Row => ({ kind: 'item', m })) : [{ kind: 'empty' } as Row])]
  }, [dq, cat])
  const ql = lang === 'bn' ? 'bn' : 'en'

  return (
    <FlashList
      data={rows}
      keyExtractor={(r) => (r.kind === 'item' ? r.m.id : r.kind)}
      getItemType={(r) => r.kind}
      stickyHeaderIndices={[0]}
      stickyHeaderConfig={{ offset, useNativeDriver: true }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: inset }}
      ListHeaderComponent={<FeatureHero icon="tafsir" eyebrow={t({ en: `${masayel.length} rulings · Fiqh Q&A`, bn: `${n(masayel.length)}টি মাসআলা · ফিকহ প্রশ্নোত্তর`, ar: `${masayel.length} مسائل · أسئلة فقهية` })} title={t({ en: 'Everyday Islamic rulings', bn: 'দৈনন্দিন ইসলামি মাসায়েল', ar: 'أحكام شرعية يومية' })} subtitle={t({ en: 'Concise answers on worship with references. Consult a qualified scholar for personal rulings.', bn: 'ইবাদতের সংক্ষিপ্ত উত্তর, রেফারেন্সসহ। ব্যক্তিগত সিদ্ধান্তে যোগ্য আলেমের পরামর্শ নিন।', ar: 'إجابات موجزة في العبادات مع المراجع. استشر عالمًا مؤهلًا في المسائل الشخصية.' })} />}
      renderItem={({ item, index }) => {
        if (item.kind === 'bar')
          return (
            <StickyBar>
              <SearchField bare value={q} onChangeText={setQ} placeholder={t({ en: 'Search questions & answers…', bn: 'প্রশ্ন ও উত্তর খুঁজুন…', ar: 'ابحث في الأسئلة والأجوبة…' })} />
              <ChipRow items={cats.map((x) => ({ id: x, label: x === 'All' ? t({ en: 'All', bn: 'সব', ar: 'الكل' }) : categoryLabel(x, lang) }))} value={cat} onChange={setCat} />
            </StickyBar>
          )
        if (item.kind === 'empty')
          return <StateView icon="search" title={t({ en: 'No matching questions', bn: 'কোনো প্রশ্ন পাওয়া যায়নি', ar: 'لا توجد أسئلة مطابقة' })} action={t({ en: 'Clear filters', bn: 'ফিল্টার মুছুন', ar: 'مسح عوامل التصفية' })} onAction={() => (setQ(''), setCat('All'))} />
        const m = item.m
        return (
          <Animated.View entering={enterItem(index, 18)} style={{ paddingHorizontal: gutter, paddingVertical: 5 }}>
            <PressableScale onPress={() => router.push({ pathname: '/masayel/[id]', params: { id: m.id } })} scaleTo={0.985} accessibilityLabel={m.question[ql]} style={[{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }, shadow(1)]}>
              <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={categoryIcon(m.category)} size={26} />
              </View>
              <View style={{ flex: 1, gap: space.xs + 2 }}>
                <Pill label={categoryLabel(m.category, lang)} tone="gold" />
                <Txt variant="callout" script={ql === 'bn' ? 'bn' : 'display'} weight="bold" numberOfLines={3}>
                  {m.question[ql]}
                </Txt>
                <Txt variant="caption" tone="muted" script={ql === 'bn' ? 'bn' : 'en'} numberOfLines={2}>
                  {m.answer[ql]}
                </Txt>
              </View>
              <View style={{ alignSelf: 'center' }}>
                <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
              </View>
            </PressableScale>
          </Animated.View>
        )
      }}
    />
  )
}
