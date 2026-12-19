import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated'
import { arabicLetters, letterForms, makhrajGroups } from '@shared/data/learn/alphabet'
import words from '@shared/data/learn/alphabet-words.json'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { Glyph, PressableScale, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { GlassIconButton } from '../_shared/glass-controls'
import { ArabicText, DisplayArabic, Label } from '../more/kit'

const W = words as Record<string, { word: string; ref: string }>

/**
 * One letter: the four shapes, sound, makhraj and a Quran word. Presented as a native form sheet (detents, grabber,
 * swipe to dismiss, Liquid Glass chrome on iOS 26); the arrows page to the neighbouring letter in place.
 */
export function LetterSheet({ id }: { id: string }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const i = arabicLetters.findIndex((x) => x.id === id)
  const l = arabicLetters[i]
  if (!l) return <StateView icon="search" title={t({ en: 'Letter not found', bn: 'হরফ পাওয়া যায়নি', ar: 'الحرف غير موجود' })} />
  const f = letterForms(l)
  const w = W[l.id]
  const go = (d: number) => router.setParams({ letter: arabicLetters[(i + d + arabicLetters.length) % arabicLetters.length].id })
  const forms: [string, string][] = [
    [t({ en: 'Alone', bn: 'এককভাবে', ar: 'منفصل' }), f.isolated],
    [t({ en: 'Start', bn: 'শুরুতে', ar: 'أول' }), f.initial],
    [t({ en: 'Middle', bn: 'মাঝে', ar: 'وسط' }), f.medial],
    [t({ en: 'End', bn: 'শেষে', ar: 'آخر' }), f.final],
  ]
  return (
    <Animated.ScrollView key={l.id} entering={FadeIn.duration(160)} contentContainerStyle={{ padding: gutter, paddingTop: space.xl, paddingBottom: 48, gap: space.lg }} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <GlassIconButton onHero={false} icon="chevron.left" label={t({ en: 'Previous letter', bn: 'আগের হরফ', ar: 'الحرف السابق' })} size={40} onPress={() => go(-1)} haptics="select" color={c.primary} />
        <View style={{ alignItems: 'center' }}>
          <Animated.View entering={ZoomIn.springify().damping(spring.bouncy.damping).stiffness(spring.bouncy.stiffness)}>
            <DisplayArabic size={72} style={{ marginVertical: -8 }}>
              {l.ar}
            </DisplayArabic>
          </Animated.View>
          <Txt variant="heading" script="display" weight="bold" accessibilityRole="header">
            {t({ en: l.name.en, bn: l.name.bn, ar: l.name.ar })}
          </Txt>
          <Txt variant="caption" tone="muted" script={lang === 'bn' ? 'bn' : 'en'}>
            {t(l.sound)}
          </Txt>
        </View>
        <GlassIconButton onHero={false} icon="chevron.right" label={t({ en: 'Next letter', bn: 'পরের হরফ', ar: 'الحرف التالي' })} size={40} onPress={() => go(1)} haptics="select" color={c.primary} />
      </View>
      <View style={{ flexDirection: 'row-reverse', gap: space.sm }}>
        {forms.map(([label, form], k) => (
          <Animated.View key={label} entering={FadeInDown.springify().damping(20).delay(stagger(k, 50))} style={{ flex: 1, height: 88, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
            <DisplayArabic size={40} color={c.arabic} style={{ marginTop: -4 }}>
              {form}
            </DisplayArabic>
            <Txt variant="micro" tone="muted" style={{ marginTop: -8, letterSpacing: 0 }}>
              {label}
            </Txt>
          </Animated.View>
        ))}
      </View>
      <View style={{ gap: 2 }}>
        <Label style={{ marginBottom: 0 }}>{t(makhrajGroups[l.group])}</Label>
        <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'}>
          {t(l.makhraj)}
        </Txt>
      </View>
      {w ? (
        <PressableScale onPress={() => router.push({ pathname: '/surah/[id]', params: { id: w.ref.split(':')[0], ayah: w.ref.split(':')[1] } })} accessibilityLabel={w.word} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }}>
          <ArabicText size={28}>{w.word}</ArabicText>
          <Txt variant="caption" tone="muted" style={{ flex: 1 }}>
            {t({ en: 'A Quran word starting with this letter', bn: 'এই হরফ দিয়ে শুরু কুরআনের একটি শব্দ', ar: 'كلمة قرآنية تبدأ بهذا الحرف' })} · {lang === 'bn' ? getChapterLite(+w.ref.split(':')[0]).nameBn : getChapterLite(+w.ref.split(':')[0]).nameSimple} {n(w.ref)}
          </Txt>
          <Glyph name="chevron.right" size={11} color={c.mutedForeground} />
        </PressableScale>
      ) : null}
    </Animated.ScrollView>
  )
}
