import { useMemo } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { topicBySlug } from '@shared/data/content/topics'
import { duaBySlug } from '@shared/data/content/duas'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { LinearGradient } from 'expo-linear-gradient'
import { GirihPattern, Glyph, Icon, PressableScale, Skeleton, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ArabicText, Glow, Label, Pill, enter } from '../more/kit'
import { expandRefs, useRefVerses } from '../more/refs'

export function TopicDetail({ slug }: { slug: string }) {
  const topic = topicBySlug(slug)
  const { t, n, lang } = useI18n()
  const { c, shadow } = useTheme()
  const { data, isLoading, isError, refetch } = useRefVerses(topic?.refs)
  const groups = useMemo(() => {
    if (!topic || !data) return []
    const byKey = new Map(data.map((v) => [`${v.s}:${v.a}`, v]))
    return topic.refs.map((r) => ({ ref: r, verses: expandRefs([r]).map((k) => byKey.get(k)).filter((v): v is NonNullable<typeof v> => !!v) })).filter((g) => g.verses.length)
  }, [topic, data])
  if (!topic) return <StateView icon="search" title={t({ en: 'Topic not found', bn: 'বিষয়টি পাওয়া যায়নি', ar: 'الموضوع غير موجود' })} action={t({ en: 'All topics', bn: 'সব বিষয়', ar: 'كل المواضيع' })} onAction={() => router.replace('/topics')} />
  const name = lang === 'bn' ? topic.bn : lang === 'ar' && topic.ar ? topic.ar : topic.en
  const related = topic.related.map((s) => topicBySlug(s)).filter((x): x is NonNullable<typeof x> => !!x)
  const duas = topic.duas.map((s) => duaBySlug(s)).filter((x): x is NonNullable<typeof x> => !!x)
  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 120, paddingTop: space.md, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={enter(0)} style={{ borderRadius: radius.xxl, overflow: 'hidden', borderCurve: 'continuous' }}>
          <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
          <GirihPattern color="#f6dc90" opacity={0.13} size={92} />
          <Glow color="#f6dc90" size={240} opacity={0.28} style={{ right: -70, top: -90 }} />
          <View style={{ padding: space.xl, gap: space.sm }}>
            <Txt variant="micro" weight="bold" color="#f6dc90" style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
              {t({ en: 'What does the Quran say about', bn: 'কুরআন কী বলে', ar: 'ماذا يقول القرآن عن' })}
            </Txt>
            <Txt variant="hero" script="display" weight="bold" color="#ffffff" accessibilityRole="header" style={{ textTransform: lang === 'en' ? 'capitalize' : 'none' }}>
              {name}
            </Txt>
            <Txt variant="body" color="rgba(255,255,255,0.86)" script={lang === 'bn' ? 'bn' : 'en'}>
              {lang === 'bn' ? topic.introBn : topic.introEn}
            </Txt>
          </View>
        </Animated.View>

        <View style={{ gap: space.md }}>
          <Label>{t({ en: `${groups.length || topic.refs.length} passages`, bn: `${n(groups.length || topic.refs.length)}টি অংশ`, ar: `${groups.length || topic.refs.length} مقاطع` })}</Label>
          {isLoading
            ? Array.from({ length: 3 }, (_, i) => (
                <View key={i} style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm }}>
                  <Skeleton h={28} />
                  <Skeleton h={28} w="70%" />
                  <Skeleton h={14} />
                  <Skeleton h={14} w="85%" />
                </View>
              ))
            : isError
              ? <StateView icon="lantern" title={t({ en: 'Could not read the ayahs', bn: 'আয়াত পড়া যায়নি', ar: 'تعذّرت القراءة' })} action={t({ en: 'Try again', bn: 'আবার চেষ্টা', ar: 'أعد' })} onAction={() => refetch()} />
              : groups.map((g, i) => {
                  const first = g.verses[0]
                  const ch = getChapterLite(first.s)
                  const last = g.verses[g.verses.length - 1]
                  return (
                    <Animated.View key={g.ref} entering={enter(i + 1, 30)}>
                      <PressableScale onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(first.s), ayah: String(first.a) } })} scaleTo={0.985} accessibilityLabel={`${ch.nameSimple} ${g.ref}`} style={[{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md, borderCurve: 'continuous' }, shadow(1)]}>
                        <ArabicText size={25}>{g.verses.map((v) => v.ar).join(' ')}</ArabicText>
                        {lang === 'bn' && g.verses.some((v) => v.bt) ? (
                          <Txt variant="caption" script="bn" tone="primary">
                            {g.verses.map((v) => v.bt).filter(Boolean).join(' ')}
                          </Txt>
                        ) : null}
                        <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'}>
                          {g.verses.map((v) => (lang === 'bn' ? v.bn ?? v.en : v.en)).join(' ')}
                        </Txt>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Pill tone="gold" label={`${lang === 'bn' ? ch.nameBn : ch.nameSimple} ${n(first.s)}:${n(first.a)}${last.a !== first.a ? `–${n(last.a)}` : ''}`} />
                          <Glyph name="chevron.right" size={10} color={c.gold} />
                        </View>
                      </PressableScale>
                    </Animated.View>
                  )
                })}
        </View>

        <View style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.goldSoft, gap: space.xs, borderCurve: 'continuous' }}>
          <Txt variant="micro" weight="bold" tone="gold" style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
            {t({ en: 'Reflect', bn: 'ভাবুন', ar: 'تأمّل' })}
          </Txt>
          <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'}>
            {lang === 'bn' ? topic.reflect.bn : topic.reflect.en}
          </Txt>
        </View>

        {duas.length ? (
          <View style={{ gap: space.sm }}>
            <Label>{t({ en: 'Duas for this', bn: 'এ বিষয়ের দোয়া', ar: 'أدعية' })}</Label>
            {duas.map((d) => (
              <PressableScale key={d.slug} onPress={() => router.push({ pathname: '/duas/[id]', params: { id: d.slug } })} accessibilityLabel={t(d.title)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.accent }}>
                <Icon name="dua" size={26} />
                <Txt variant="callout" weight="semi" numberOfLines={2} style={{ flex: 1 }}>
                  {t(d.title)}
                </Txt>
                <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
              </PressableScale>
            ))}
          </View>
        ) : null}

        {related.length ? (
          <View style={{ gap: space.sm }}>
            <Label>{t({ en: 'Related topics', bn: 'সম্পর্কিত বিষয়', ar: 'مواضيع ذات صلة' })}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {related.map((r) => (
                <PressableScale key={r.slug} haptics="select" onPress={() => router.push({ pathname: '/topics/[slug]', params: { slug: r.slug } })} accessibilityLabel={r.en} style={{ paddingHorizontal: space.md, height: 36, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: c.secondary, borderWidth: 1, borderColor: c.border }}>
                  <Txt variant="caption" weight="bold" style={{ textTransform: lang === 'en' ? 'capitalize' : 'none' }}>
                    {lang === 'bn' ? r.bn : lang === 'ar' && r.ar ? r.ar : r.en}
                  </Txt>
                </PressableScale>
              ))}
            </View>
          </View>
        ) : null}
      </Animated.ScrollView>
    </>
  )
}
