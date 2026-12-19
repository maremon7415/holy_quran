import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated'
import { duaBySlug } from '@shared/data/content/duas'
import { topicBySlug } from '@shared/data/content/topics'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { GirihPattern, Icon, PressableScale, Skeleton, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { GlassButton } from '../_shared/glass-controls'
import { ArabicText } from '../more/kit'
import { useRefVerses } from '../more/refs'

const MOODS: { id: string; icon: IconName; label: { en: string; bn: string; ar: string }; slug: string; refIndex?: number }[] = [
  { id: 'anxious', icon: 'heart', label: { en: 'Anxious', bn: 'দুশ্চিন্তিত', ar: 'قلق' }, slug: 'anxiety' },
  { id: 'sad', icon: 'moon', label: { en: 'Sad', bn: 'মন খারাপ', ar: 'حزين' }, slug: 'grief-sadness', refIndex: 1 },
  { id: 'lonely', icon: 'lantern', label: { en: 'Lonely', bn: 'একাকী', ar: 'وحيد' }, slug: 'loneliness' },
  { id: 'angry', icon: 'focus', label: { en: 'Angry', bn: 'রাগান্বিত', ar: 'غاضب' }, slug: 'anger' },
  { id: 'hopeless', icon: 'sun', label: { en: 'Hopeless', bn: 'হতাশ', ar: 'يائس' }, slug: 'hopelessness' },
  { id: 'afraid', icon: 'kaaba', label: { en: 'Afraid', bn: 'ভীত', ar: 'خائف' }, slug: 'fear' },
  { id: 'guilty', icon: 'hands', label: { en: 'Guilty', bn: 'অনুতপ্ত', ar: 'نادم' }, slug: 'guilt-forgiveness', refIndex: 2 },
  { id: 'grateful', icon: 'sparkle', label: { en: 'Grateful', bn: 'কৃতজ্ঞ', ar: 'شاكر' }, slug: 'gratitude' },
  { id: 'content', icon: 'crescent', label: { en: 'At peace', bn: 'প্রশান্ত', ar: 'مطمئن' }, slug: 'contentment' },
]

/**
 * The website's "How do you feel right now?": pick a feeling, a verse and a dua open beneath it. Chips spring in with
 * a stagger, the selected chip fills with the brand colour, the panel grows with a layout spring.
 */
export function MoodPicker() {
  const { c, shadow } = useTheme()
  const { t, n, lang } = useI18n()
  const [active, setActive] = useState<string | null>(null)
  const mood = MOODS.find((m) => m.id === active)
  const topic = mood ? topicBySlug(mood.slug) : undefined
  const ref = topic?.refs[mood?.refIndex ?? 0]
  const { data, isLoading } = useRefVerses(ref ? [ref] : undefined)
  const v = data?.[0]
  const dua = topic?.duas.map((s) => duaBySlug(s)).find(Boolean)
  const ch = v ? getChapterLite(v.s) : null
  return (
    <Animated.View layout={LinearTransition.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness)} style={[{ marginHorizontal: gutter, marginTop: space.lg, padding: space.lg, borderRadius: radius.xxl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, overflow: 'hidden', borderCurve: 'continuous' }, shadow(1)]}>
      <GirihPattern color={c.gold} opacity={0.1} size={96} />
      <Txt variant="heading" script="display" weight="bold" accessibilityRole="header">
        {t({ en: 'How do you feel right now?', bn: 'এই মুহূর্তে আপনার কেমন লাগছে?', ar: 'كيف تشعر الآن؟' })}
      </Txt>
      <Txt variant="caption" tone="muted" style={{ marginTop: 2 }}>
        {t({ en: 'Choose a feeling and we will open a verse and a dua for it.', bn: 'একটি অনুভূতি বেছে নিন, আমরা তার জন্য একটি আয়াত ও দোয়া দেখাব।', ar: 'اختر شعورًا وسنعرض لك آية ودعاءً له.' })}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md }} accessibilityRole="tablist">
        {MOODS.map((m, i) => {
          const on = m.id === active
          return (
            <Animated.View key={m.id} entering={ZoomIn.springify().damping(spring.bouncy.damping).stiffness(spring.bouncy.stiffness).delay(stagger(i, 40))}>
              <PressableScale haptics="select" scaleTo={0.94} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t(m.label)} onPress={() => setActive(on ? null : m.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 42, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: on ? c.primary : c.background, borderWidth: 1, borderColor: on ? c.primary : c.border }}>
                <Icon name={m.icon} size={22} />
                <Txt variant="callout" weight="bold" color={on ? c.primaryForeground : c.foreground}>
                  {t(m.label)}
                </Txt>
              </PressableScale>
            </Animated.View>
          )
        })}
      </View>
      {mood && topic ? (
        <Animated.View key={mood.id} entering={FadeInDown.springify().damping(22)} exiting={FadeOut.duration(120)} style={{ marginTop: space.lg, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.goldSoft, gap: space.sm, borderCurve: 'continuous' }}>
          {v ? (
            <Animated.View entering={FadeIn.duration(220)} style={{ gap: space.sm }}>
              <ArabicText size={24}>{v.ar}</ArabicText>
              <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'}>
                {lang === 'bn' ? v.bn ?? v.en : v.en}
              </Txt>
              <PressableScale hitSlop={8} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(v.s), ayah: String(v.a) } })} accessibilityLabel={`${ch?.nameSimple} ${v.s}:${v.a}`} style={{ alignSelf: 'flex-start' }}>
                <Txt variant="caption" weight="bold" tone="primary">
                  {lang === 'bn' ? ch?.nameBn : ch?.nameSimple} {n(v.s)}:{n(v.a)}
                </Txt>
              </PressableScale>
            </Animated.View>
          ) : isLoading ? (
            <View style={{ gap: space.sm }}>
              <Skeleton h={30} />
              <Skeleton h={14} w="80%" />
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs }}>
            <GlassButton size="md" label={`${t({ en: 'More on', bn: 'আরও দেখুন:', ar: 'المزيد عن' })} ${lang === 'bn' ? topic.bn : lang === 'ar' && topic.ar ? topic.ar : topic.en}`} icon="arrow.right" onPress={() => router.push({ pathname: '/topics/[slug]', params: { slug: topic.slug } })} />
            {dua ? (
              <PressableScale haptics="tap" onPress={() => router.push({ pathname: '/duas/[id]', params: { id: dua.slug } })} accessibilityLabel={t(dua.title)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 46, paddingHorizontal: space.lg, borderRadius: 23, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
                <Icon name="dua" size={20} />
                <Txt variant="callout" weight="bold" numberOfLines={1} style={{ maxWidth: 220 }}>
                  {t(dua.title)}
                </Txt>
              </PressableScale>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </Animated.View>
  )
}
