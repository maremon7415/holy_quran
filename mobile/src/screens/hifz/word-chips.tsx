import { memo } from 'react'
import { View } from 'react-native'
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated'
import { firstLetter } from '@shared/lib/hifz/words'
import { PressableScale, Txt } from '@/components/ui'
import { quranFonts , radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import type { ArabicFont } from '@shared/lib/stores/reader'

const WordChip = memo(function WordChip({ word, hidden, hint, font, size, onReveal }: { word: string; hidden: boolean; hint: boolean; font: ArabicFont; size: number; onReveal: () => void }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const q = quranFonts[font]
  if (!hidden) {
    return (
      <Animated.View entering={ZoomIn.duration(200)}>
        <Txt script="ar" style={{ fontFamily: q.family, fontSize: size, lineHeight: size * q.lineHeight, color: c.arabic }}>
          {word}
        </Txt>
      </Animated.View>
    )
  }
  const len = word.replace(/[^ء-ي]/g, '').length
  return (
    <PressableScale haptics="select" scaleTo={0.92} onPress={onReveal} accessibilityLabel={t({ en: 'Hidden word, tap to reveal', bn: 'লুকানো শব্দ, দেখতে ট্যাপ করুন', ar: 'كلمة مخفية، اضغط لإظهارها' })} style={{ height: size * 1.25, minWidth: 34, width: 22 + len * size * 0.34, borderRadius: radius.md, backgroundColor: c.accent, borderWidth: 1, borderColor: c.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginVertical: space.xs }}>
      {hint ? (
        <Animated.View entering={FadeIn.duration(200)}>
          <Txt script="ar" style={{ fontFamily: q.family, fontSize: size * 0.8, lineHeight: size * 1.2, color: c.primary, opacity: 0.55 }}>
            {firstLetter(word)}
          </Txt>
        </Animated.View>
      ) : null}
    </PressableScale>
  )
})

/** The ayah as tappable word slots: hidden words are dashed pills (optionally with the first letter as a hint). */
export function WordChips({ words, hidden, hint, font, size, onReveal }: { words: string[]; hidden: Set<number>; hint: boolean; font: ArabicFont; size: number; onReveal: (i: number) => void }) {
  return (
    <View accessibilityLanguage="ar" style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', columnGap: space.md, rowGap: space.xs }}>
      {words.map((w, i) => (
        <WordChip key={i} word={w} hidden={hidden.has(i)} hint={hint} font={font} size={size} onReveal={() => onReveal(i)} />
      ))}
    </View>
  )
}
