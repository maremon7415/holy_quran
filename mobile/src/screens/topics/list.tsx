import { useDeferredValue, useMemo, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { topicCategories, topics } from '@shared/data/content/topics'
import type { Topic } from '@shared/data/content/types'
import { Glyph, Icon, PressableScale, StateView, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { FeatureHero, SearchField, StickyBar, enterItem, useStickyOffset } from '../more/kit'
import { MoodPicker } from './mood-picker'

const norm = (s: string) => s.toLowerCase()
type Row = { kind: 'bar' } | { kind: 'empty' } | { kind: 'head'; id: string; title: string; blurb: string; icon: IconName } | { kind: 'topic'; topic: Topic; icon: IconName }

export function TopicsScreen() {
  const { t, n, lang } = useI18n()
  const { c, shadow } = useTheme()
  const [q, setQ] = useState('')
  const dq = useDeferredValue(norm(q.trim()))
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [{ kind: 'bar' }]
    for (const cat of topicCategories) {
      const list = topics.filter((x) => x.cat === cat.id && (!dq || norm([x.en, x.bn, x.ar, ...x.keywords].filter(Boolean).join(' ')).includes(dq)))
      if (!list.length) continue
      out.push({ kind: 'head', id: cat.id, title: t(cat.title), blurb: t(cat.blurb), icon: cat.icon as IconName })
      for (const x of list) out.push({ kind: 'topic', topic: x, icon: cat.icon as IconName })
    }
    if (out.length === 1) out.push({ kind: 'empty' })
    return out
  }, [dq, t])
  const offset = useStickyOffset()

  return (
    <FlashList
      data={rows}
      keyExtractor={(r) => (r.kind === 'head' ? `h-${r.id}` : r.kind === 'topic' ? r.topic.slug : r.kind)}
      stickyHeaderIndices={[0]}
      stickyHeaderConfig={{ offset, useNativeDriver: true }}
      getItemType={(r) => r.kind}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: 120 }}
      ListHeaderComponent={
        <View>
          <FeatureHero icon="topics" eyebrow={t({ en: `${topics.length} topics`, bn: `${n(topics.length)}টি বিষয়`, ar: `${topics.length} موضوعًا` })} title={t({ en: 'What does the Quran say about…', bn: 'কুরআন কী বলে…', ar: 'ماذا يقول القرآن عن…' })} subtitle={t({ en: 'Pick a subject — patience, anxiety, parents, rizq — and read the ayahs about it.', bn: 'একটি বিষয় বেছে নিন — ধৈর্য, দুশ্চিন্তা, বাবা-মা, রিজিক — এবং সংশ্লিষ্ট আয়াত পড়ুন।', ar: 'اختر موضوعًا واقرأ الآيات المتعلقة به.' })} />
          {!dq ? <MoodPicker /> : null}
        </View>
      }
      renderItem={({ item, index }) =>
        item.kind === 'bar' ? (
          <StickyBar>
            <SearchField bare value={q} onChangeText={setQ} placeholder={t({ en: 'Search topics (patience, parents…)', bn: 'বিষয় খুঁজুন (ধৈর্য, বাবা-মা…)', ar: 'ابحث في المواضيع' })} />
          </StickyBar>
        ) : item.kind === 'empty' ? (
          <StateView icon="search" title={t({ en: 'No topic found', bn: 'কোনো বিষয় পাওয়া যায়নি', ar: 'لا نتائج' })} action={t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })} onAction={() => setQ('')} />
        ) : item.kind === 'head' ? (
          <View accessibilityRole="header" style={{ paddingHorizontal: gutter, marginTop: space.xl, marginBottom: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name={item.icon} size={30} />
            <View style={{ flex: 1 }}>
              <Txt variant="heading" script="display" weight="semi">
                {item.title}
              </Txt>
              <Txt variant="caption" tone="muted" numberOfLines={1}>
                {item.blurb}
              </Txt>
            </View>
          </View>
        ) : (
          <Animated.View entering={enterItem(index, 18)} style={{ paddingHorizontal: gutter, paddingVertical: 4 }}>
            <PressableScale onPress={() => router.push({ pathname: '/topics/[slug]', params: { slug: item.topic.slug } })} scaleTo={0.985} accessibilityLabel={lang === 'bn' ? item.topic.bn : item.topic.en} style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md + 2, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }, shadow(1)]}>
              <View style={{ flex: 1 }}>
                <Txt variant="callout" weight="bold" style={{ textTransform: lang === 'en' ? 'capitalize' : 'none' }}>
                  {lang === 'bn' ? item.topic.bn : lang === 'ar' && item.topic.ar ? item.topic.ar : item.topic.en}
                </Txt>
                <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
                  {n(item.topic.refs.length)} {t({ en: 'passages', bn: 'টি অংশ', ar: 'مقاطع' })}
                </Txt>
              </View>
              <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
            </PressableScale>
          </Animated.View>
        )
      }
    />
  )
}
