import { useDeferredValue, useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import Animated, { LinearTransition } from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { duaCategories, duas } from '@shared/data/content/duas'
import type { Dua, DuaCategory } from '@shared/data/content/types'
import { useAppStore } from '@shared/lib/store'
import { Glyph, Icon, PressableScale, StateView, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ArabicText, FeatureHero, SearchField, enter } from '../more/kit'
import { BookmarkButton } from './bookmark-button'

type Cat = 'all' | 'saved' | DuaCategory

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '')

function haystack(d: Dua) {
  return norm([d.title.en, d.title.bn, d.title.ar, d.tl, d.source, d.meaning?.en, d.meaning?.bn, ...(d.keywords ?? [])].filter(Boolean).join(' | '))
}
const index = new Map(duas.map((d) => [d.slug, haystack(d)]))

export function DuasScreen() {
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<Cat>('all')
  const dq = useDeferredValue(norm(q.trim()))
  const saved = useAppStore((s) => s.bookmarkedDuas)
  const toggle = useAppStore((s) => s.toggleDuaBookmark)

  const rows = useMemo(() => {
    let r = duas
    if (cat === 'saved') r = r.filter((d) => saved.includes(d.slug))
    else if (cat !== 'all') r = r.filter((d) => d.cat === cat)
    if (dq) {
      const words = dq.split(/\s+/)
      r = r.filter((d) => words.every((w) => index.get(d.slug)!.includes(w)))
    }
    return r
  }, [cat, dq, saved])

  const catIcon = (id: string) => (duaCategories.find((x) => x.id === id)?.icon ?? 'dua') as IconName
  const chips: { id: Cat; label: string; icon?: IconName }[] = [
    { id: 'all', label: t({ en: 'All', bn: 'সব', ar: 'الكل' }) },
    { id: 'saved', label: `${t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'المحفوظة' })}${saved.length ? ` · ${n(saved.length)}` : ''}` },
    ...duaCategories.map((x) => ({ id: x.id as Cat, label: t(x.title), icon: x.icon as IconName })),
  ]

  return (
    <FlashList
      data={rows}
      keyExtractor={(d) => d.slug}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: 120 }}
      ListHeaderComponent={
        <View>
          <FeatureHero icon="dua" eyebrow={t({ en: `${duas.length} authentic duas`, bn: `${n(duas.length)}টি সহীহ দোয়া`, ar: `${duas.length} دعاءً موثّقًا` })} title={t({ en: 'Supplications for every moment', bn: 'জীবনের প্রতিটি মুহূর্তের দোয়া', ar: 'أدعية لكل موقف' })} subtitle={t({ en: 'Arabic, pronunciation, meaning and the source of each dua.', bn: 'আরবি, উচ্চারণ, অর্থ ও প্রতিটি দোয়ার উৎস।', ar: 'النص والنطق والمعنى ومصدر كل دعاء.' })} />
          <View style={{ paddingHorizontal: gutter, paddingTop: space.lg }}>
            <SearchField value={q} onChangeText={setQ} placeholder={t({ en: 'Search duas, words or sources', bn: 'দোয়া, শব্দ বা উৎস খুঁজুন', ar: 'ابحث في الأدعية' })} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, paddingVertical: space.md, gap: space.sm }}>
            {chips.map((x) => {
              const on = cat === x.id
              return (
                <PressableScale key={x.id} haptics="select" scaleTo={0.94} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setCat(x.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: on ? c.primary : c.card, borderWidth: 1, borderColor: on ? c.primary : c.border }}>
                  {x.icon ? <Icon name={x.icon} size={20} /> : x.id === 'saved' ? <Glyph name="bookmark.fill" size={13} color={on ? c.primaryForeground : c.gold} /> : null}
                  <Txt variant="caption" weight="bold" color={on ? c.primaryForeground : c.foreground}>
                    {x.label}
                  </Txt>
                </PressableScale>
              )
            })}
          </ScrollView>
        </View>
      }
      ListEmptyComponent={
        cat === 'saved' && !dq ? (
          <StateView icon="bookmark" title={t({ en: 'No saved duas yet', bn: 'এখনও কোনো দোয়া সংরক্ষিত নেই', ar: 'لا أدعية محفوظة بعد' })} body={t({ en: 'Tap the bookmark on any dua to keep it here. Saved duas sync with noorquran.io.', bn: 'যেকোনো দোয়ায় বুকমার্ক চাপুন, এখানে জমা থাকবে। noorquran.io-র সাথে সিঙ্ক হয়।', ar: 'اضغط على الإشارة لحفظ الدعاء هنا.' })} />
        ) : (
          <StateView icon="search" title={t({ en: 'No duas found', bn: 'কোনো দোয়া পাওয়া যায়নি', ar: 'لا نتائج' })} body={t({ en: 'Try another word, or clear the filter.', bn: 'অন্য শব্দে খুঁজুন বা ফিল্টার সরান।', ar: 'جرّب كلمة أخرى.' })} action={t({ en: 'Show all', bn: 'সব দেখুন', ar: 'عرض الكل' })} onAction={() => (setQ(''), setCat('all'))} />
        )
      }
      renderItem={({ item, index: i }) => <DuaRow d={item} i={i} icon={catIcon(item.cat)} saved={saved.includes(item.slug)} onToggle={() => toggle(item.slug)} lang={lang} />}
    />
  )
}

function DuaRow({ d, i, icon, saved, onToggle, lang }: { d: Dua; i: number; icon: IconName; saved: boolean; onToggle: () => void; lang: string }) {
  const { c, shadow } = useTheme()
  const { t } = useI18n()
  const title = t(d.title)
  const hasAr = !!d.ar
  return (
    <Animated.View entering={enter(i, 24)} layout={LinearTransition.springify().damping(26)} style={{ paddingHorizontal: gutter, paddingVertical: space.xs + 1 }}>
      <PressableScale onPress={() => router.push({ pathname: '/duas/[id]', params: { id: d.slug } })} scaleTo={0.985} accessibilityLabel={title} style={[{ backgroundColor: c.card, borderRadius: radius.xl, borderWidth: 1, borderColor: c.border, padding: space.lg, borderCurve: 'continuous', gap: space.sm }, shadow(1)]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
          <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
            <Icon name={icon} size={28} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="callout" weight="bold" numberOfLines={2} script={lang === 'bn' ? 'bn' : lang === 'ar' ? 'ar' : 'en'}>
              {title}
            </Txt>
            <Txt variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
              {d.source}
            </Txt>
          </View>
          <View style={{ width: 40 }} />
        </View>
        {hasAr ? (
          <ArabicText size={19} numberOfLines={1} style={{ opacity: 0.9 }}>
            {d.ar}
          </ArabicText>
        ) : null}
      </PressableScale>
      <View style={{ position: 'absolute', top: space.xs + 1 + space.lg, right: gutter + space.lg }}>
        <BookmarkButton saved={saved} onToggle={onToggle} size={16} />
      </View>
    </Animated.View>
  )
}
