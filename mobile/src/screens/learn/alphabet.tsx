import { View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { arabicLetters } from '@shared/data/learn/alphabet'
import { Glyph, Icon, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { DisplayArabic, FeatureHero, enter } from '../more/kit'
import { useLetterQuiz } from './quiz-store'
import { ScholarNote } from './kit'

const GAP = space.sm + 2

export function AlphabetScreen() {
  const { t, n } = useI18n()
  const { c, shadow } = useTheme()
  const { width } = useWindowDimensions()
  const best = useLetterQuiz((s) => s.best)
  const cols = 4
  const cell = (Math.min(width, 700) - gutter * 2 - GAP * (cols - 1)) / cols
  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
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
            const on = false
            return (
              <Animated.View key={l.id} entering={ZoomIn.springify().damping(spring.bouncy.damping).stiffness(spring.bouncy.stiffness).delay(stagger(i, 16, 28))}>
                <PressableScale
                  onPress={() => {
                    haptic.select()
                    router.push({ pathname: '/learn/arabic-alphabet/[letter]', params: { letter: l.id } })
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
    </View>
  )
}
