import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated from 'react-native-reanimated'
import examples from '@shared/data/learn/tajweed-examples.json'
import { tajweedBySlug, tajweedGroups } from '@shared/data/learn/tajweed'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { Glyph, PressableScale, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ArabicText, DisplayArabic, Label, Pill, enter } from '../more/kit'
import { Disclosure, ScholarNote, SectionTitle } from './kit'
import { TajweedText, tajweedColor } from './tajweed'

interface Ex {
  ref: string
  html: string
  classes: string[]
}
type ExFile = { rules: Record<string, { groups: { id: string; examples: Ex[] }[] }> }

export function TajweedRule({ slug }: { slug: string }) {
  const r = tajweedBySlug(slug)
  const { t, n, lang } = useI18n()
  const { c, dark } = useTheme()
  if (!r) return <StateView icon="search" title={t({ en: 'Rule not found', bn: 'নিয়মটি পাওয়া যায়নি', ar: 'الحكم غير موجود' })} action={t({ en: 'All rules', bn: 'সব নিয়ম', ar: 'كل الأحكام' })} onAction={() => router.replace('/learn/tajweed')} />
  const col = tajweedColor(r.cls, dark) ?? c.primary
  const groups = (examples as unknown as ExFile).rules[slug]?.groups ?? []
  const bodyScript = lang === 'bn' ? 'bn' : 'en'
  return (
    <>
      <Stack.Screen options={{ title: t(r.name) }} />
      <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 120, paddingTop: space.md, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={enter(0)} style={{ padding: space.xl, borderRadius: radius.xxl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: 'center', gap: space.xs, borderCurve: 'continuous' }}>
          <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: col }} />
          <DisplayArabic size={46} color={col}>
            {r.ar}
          </DisplayArabic>
          <Txt variant="heading" script="display" weight="bold" center accessibilityRole="header">
            {t(r.name)}
          </Txt>
          <Txt variant="callout" tone="muted" center script={bodyScript}>
            {t(r.summary)}
          </Txt>
          <Pill label={t(tajweedGroups[r.group].title)} tone="accent" />
        </Animated.View>

        <Animated.View entering={enter(1)} style={{ gap: space.sm }}>
          <Label>{t({ en: 'Definition', bn: 'সংজ্ঞা', ar: 'التعريف' })}</Label>
          <Txt variant="body" script={bodyScript}>
            {t(r.definition)}
          </Txt>
        </Animated.View>

        {r.letters ? (
          <Animated.View entering={enter(2)} style={{ gap: space.sm }}>
            <Label>{t({ en: 'Letters', bn: 'হরফ', ar: 'الحروف' })}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {r.letters.ar.map((l, i) => (
                <View key={i} style={{ minWidth: 48, height: 52, paddingHorizontal: space.sm, borderRadius: radius.md, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt script="ar" style={{ fontFamily: 'Amiri_700Bold', fontSize: 26, lineHeight: 46, color: col }}>
                    {l}
                  </Txt>
                </View>
              ))}
            </View>
            <Txt variant="caption" tone="muted" script={bodyScript}>
              {t(r.letters.note)}
            </Txt>
          </Animated.View>
        ) : null}

        <View style={{ gap: space.sm }}>
          <Label>{t({ en: 'How to pronounce', bn: 'কীভাবে পড়বেন', ar: 'كيفية النطق' })}</Label>
          {r.how.map((h, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: col, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                <Txt variant="micro" weight="bold" color="#ffffff" style={{ letterSpacing: 0 }}>
                  {n(i + 1)}
                </Txt>
              </View>
              <Txt variant="callout" style={{ flex: 1 }}>
                {t(h)}
              </Txt>
            </View>
          ))}
        </View>

        {groups.length ? (
          <View>
            <SectionTitle>{t({ en: 'Examples from the Quran', bn: 'কুরআন থেকে উদাহরণ', ar: 'أمثلة من القرآن' })}</SectionTitle>
            {groups.map((g) => (
              <View key={g.id} style={{ gap: space.sm, marginBottom: space.lg }}>
                {r.groups?.[g.id] ? (
                  <Txt variant="callout" weight="bold" tone="primary">
                    {t(r.groups[g.id])}
                  </Txt>
                ) : null}
                {g.examples.map((e, i) => {
                  const [s, a] = e.ref.split(':').map(Number)
                  return (
                    <PressableScale key={i} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(s), ayah: String(a) } })} scaleTo={0.985} accessibilityLabel={`${getChapterLite(s).nameSimple} ${e.ref}`} style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm, borderCurve: 'continuous' }}>
                      <TajweedText html={e.html} size={28} />
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Txt variant="micro" weight="bold" tone="gold">
                          {lang === 'bn' ? getChapterLite(s).nameBn : getChapterLite(s).nameSimple} {n(e.ref)}
                        </Txt>
                        <Glyph name="chevron.right" size={10} color={c.gold} />
                      </View>
                    </PressableScale>
                  )
                })}
              </View>
            ))}
          </View>
        ) : null}

        {r.mistakes.length ? (
          <View style={{ gap: space.sm }}>
            <Label>{t({ en: 'Common mistakes', bn: 'সাধারণ ভুল', ar: 'أخطاء شائعة' })}</Label>
            {r.mistakes.map((m, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
                <Txt variant="callout" tone="danger">
                  •
                </Txt>
                <Txt variant="callout" style={{ flex: 1 }}>
                  {t(m)}
                </Txt>
              </View>
            ))}
          </View>
        ) : null}

        {r.faqs.length ? (
          <View style={{ gap: space.sm }}>
            <Label>{t({ en: 'Questions', bn: 'প্রশ্নোত্তর', ar: 'أسئلة' })}</Label>
            {r.faqs.map((f, i) => (
              <Disclosure key={i} title={t(f.q)}>
                <Txt variant="callout">{t(f.a)}</Txt>
              </Disclosure>
            ))}
          </View>
        ) : null}

        {r.related.length ? (
          <View style={{ gap: space.sm }}>
            <Label>{t({ en: 'Related rules', bn: 'সম্পর্কিত নিয়ম', ar: 'أحكام ذات صلة' })}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {r.related.map((s) => {
                const rr = tajweedBySlug(s)
                return rr ? (
                  <PressableScale key={s} haptics="select" onPress={() => router.push({ pathname: '/learn/tajweed/[rule]', params: { rule: s } })} accessibilityLabel={t(rr.name)} style={{ paddingHorizontal: space.md, height: 36, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: c.secondary, borderWidth: 1, borderColor: c.border }}>
                    <Txt variant="caption" weight="bold">
                      {t(rr.name)}
                    </Txt>
                  </PressableScale>
                ) : null
              })}
            </View>
          </View>
        ) : null}
        <ScholarNote />
      </Animated.ScrollView>
    </>
  )
}
