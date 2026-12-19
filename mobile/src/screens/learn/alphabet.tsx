import { useState } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, ZoomIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { arabicLetters, letterForms, makhrajGroups, type ArabicLetter } from '@shared/data/learn/alphabet'
import words from '@shared/data/learn/alphabet-words.json'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { Glyph, Icon, IconButton, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { ArabicText, DisplayArabic, FeatureHero, Label, enter } from '../more/kit'
import { useLetterQuiz } from './quiz-store'
import { ScholarNote } from './kit'

const W = words as Record<string, { word: string; ref: string }>
const GAP = space.sm + 2

export function AlphabetScreen() {
  const { t, n } = useI18n()
  const { c, shadow } = useTheme()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [sel, setSel] = useState<ArabicLetter | null>(null)
  const best = useLetterQuiz((s) => s.best)
  const cols = 4
  const cell = (Math.min(width, 700) - gutter * 2 - GAP * (cols - 1)) / cols
  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: sel ? 420 : 120 }} showsVerticalScrollIndicator={false}>
        <FeatureHero icon="read" eyebrow={t({ en: '28 letters', bn: '২৮টি হরফ', ar: '28 حرفًا' })} title={t({ en: 'The Arabic alphabet', bn: 'আরবি বর্ণমালা', ar: 'الحروف العربية' })} subtitle={t({ en: 'Tap a letter for its four shapes, sound, makhraj and a Quran word that starts with it.', bn: 'হরফে চাপ দিয়ে দেখুন চার আকৃতি, উচ্চারণ, মাখরাজ ও কুরআনের একটি শব্দ।', ar: 'اضغط على حرف لترى أشكاله ومخرجه.' })} />
        <Animated.View entering={enter(1)} style={{ paddingHorizontal: gutter, marginTop: space.lg }}>
          <PressableScale onPress={() => router.push('/learn/arabic-alphabet/quiz' as never)} scaleTo={0.985} accessibilityLabel={t({ en: 'Start the letter quiz', bn: 'বর্ণ কুইজ শুরু করুন', ar: 'ابدأ الاختبار' })} style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.goldSoft, borderCurve: 'continuous' }]}>
            <Icon name="streak" size={34} />
            <View style={{ flex: 1 }}>
              <Txt variant="subheading" weight="bold">
                {t({ en: 'Test yourself', bn: 'নিজেকে যাচাই করুন', ar: 'اختبر نفسك' })}
              </Txt>
              <Txt variant="caption" tone="muted">
                {best ? t({ en: `Best score: ${best}/10`, bn: `সেরা স্কোর: ${n(best)}/${n(10)}`, ar: `أفضل نتيجة: ${best}/10` }) : t({ en: '10 questions · name the letter', bn: '১০টি প্রশ্ন · হরফের নাম বলুন', ar: '10 أسئلة' })}
              </Txt>
            </View>
            <Glyph name="chevron.right" size={13} color={c.gold} />
          </PressableScale>
        </Animated.View>
        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: GAP, paddingHorizontal: gutter, marginTop: space.lg, alignSelf: 'center', width: Math.min(width, 700) }} accessibilityLabel={t({ en: 'Arabic letters, right to left', bn: 'আরবি হরফ, ডান থেকে বামে', ar: 'الحروف من اليمين' })}>
          {arabicLetters.map((l, i) => {
            const on = sel?.id === l.id
            return (
              <Animated.View key={l.id} entering={ZoomIn.springify().damping(spring.bouncy.damping).stiffness(spring.bouncy.stiffness).delay(stagger(i, 16, 28))}>
                <PressableScale
                  onPress={() => {
                    haptic.select()
                    setSel(on ? null : l)
                  }}
                  haptics={false}
                  scaleTo={0.92}
                  accessibilityLabel={`${l.name.en}`}
                  accessibilityState={{ selected: on }}
                  style={[{ width: cell, height: cell * 1.1, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', paddingBottom: 4, backgroundColor: on ? c.primary : c.card, borderWidth: 1, borderColor: on ? c.primary : c.border, borderCurve: 'continuous' }, on ? null : shadow(1)]}>
                  <View style={{ height: cell * 0.62, alignItems: 'center', justifyContent: 'center' }}>
                    <DisplayArabic size={36} color={on ? c.primaryForeground : c.arabic} style={{ marginTop: -4 }}>
                      {l.ar}
                    </DisplayArabic>
                  </View>
                  <Txt variant="micro" weight="bold" numberOfLines={1} color={on ? c.primaryForeground : c.mutedForeground} style={{ letterSpacing: 0 }}>
                    {t({ en: l.name.en, bn: l.name.bn, ar: l.name.ar })}
                  </Txt>
                </PressableScale>
              </Animated.View>
            )
          })}
        </View>
        <View style={{ paddingHorizontal: gutter, marginTop: space.xl }}>
          <ScholarNote />
        </View>
      </Animated.ScrollView>
      {sel ? (
        <Animated.View entering={SlideInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness)} exiting={SlideOutDown.duration(160)} style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.popover, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, borderWidth: 1, borderBottomWidth: 0, borderColor: c.border, paddingBottom: insets.bottom + space.md, borderCurve: 'continuous' }, shadow(3)]}>
          <LetterPanel l={sel} onClose={() => setSel(null)} onNav={(d) => setSel(arabicLetters[(arabicLetters.findIndex((x) => x.id === sel.id) + d + 28) % 28])} />
        </Animated.View>
      ) : null}
    </View>
  )
}

function LetterPanel({ l, onClose, onNav }: { l: ArabicLetter; onClose: () => void; onNav: (d: number) => void }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const f = letterForms(l)
  const w = W[l.id]
  const forms: [string, string][] = [
    [t({ en: 'Alone', bn: 'এককভাবে', ar: 'منفصل' }), f.isolated],
    [t({ en: 'Start', bn: 'শুরুতে', ar: 'أول' }), f.initial],
    [t({ en: 'Middle', bn: 'মাঝে', ar: 'وسط' }), f.medial],
    [t({ en: 'End', bn: 'শেষে', ar: 'آخر' }), f.final],
  ]
  return (
    <Animated.View key={l.id} entering={FadeIn.duration(160)} exiting={FadeOut.duration(80)} style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron.left" label={t({ en: 'Previous letter', bn: 'আগের হরফ', ar: 'الحرف السابق' })} size={36} onPress={() => onNav(-1)} />
        <View style={{ alignItems: 'center' }}>
          <Txt variant="heading" script="display" weight="bold">
            {t({ en: l.name.en, bn: l.name.bn, ar: l.name.ar })}
          </Txt>
          <Txt variant="caption" tone="muted" script={lang === 'bn' ? 'bn' : 'en'}>
            {t(l.sound)}
          </Txt>
        </View>
        <IconButton icon="close" label={t({ en: 'Close', bn: 'বন্ধ', ar: 'إغلاق' })} size={36} onPress={onClose} />
      </View>
      <View style={{ flexDirection: 'row-reverse', gap: space.sm }}>
        {forms.map(([label, form]) => (
          <View key={label} style={{ flex: 1, height: 84, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <DisplayArabic size={40} color={c.arabic} style={{ marginTop: -4 }}>
              {form}
            </DisplayArabic>
            <Txt variant="micro" tone="muted" style={{ marginTop: -8, letterSpacing: 0 }}>
              {label}
            </Txt>
          </View>
        ))}
      </View>
      <View style={{ gap: 2 }}>
        <Label style={{ marginBottom: 0 }}>{t(makhrajGroups[l.group])}</Label>
        <Txt variant="caption" script={lang === 'bn' ? 'bn' : 'en'}>
          {t(l.makhraj)}
        </Txt>
      </View>
      {w ? (
        <PressableScale onPress={() => router.push({ pathname: '/surah/[id]', params: { id: w.ref.split(':')[0], ayah: w.ref.split(':')[1] } })} accessibilityLabel={w.word} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
          <ArabicText size={28}>{w.word}</ArabicText>
          <Txt variant="caption" tone="muted" style={{ flex: 1 }}>
            {t({ en: 'A Quran word starting with this letter', bn: 'এই হরফ দিয়ে শুরু কুরআনের একটি শব্দ', ar: 'كلمة قرآنية تبدأ بهذا الحرف' })} · {lang === 'bn' ? getChapterLite(+w.ref.split(':')[0]).nameBn : getChapterLite(+w.ref.split(':')[0]).nameSimple} {n(w.ref)}
          </Txt>
          <Glyph name="chevron.right" size={11} color={c.mutedForeground} />
        </PressableScale>
      ) : null}
    </Animated.View>
  )
}
