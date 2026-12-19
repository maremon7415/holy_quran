/**
 * The Arabic of one ayah: plain, tajweed-coloured, or tokenised with the recited word lit.
 * Line height comes from the face's metrics (quranFonts[font].lineHeight) so stacked harakat
 * never clip. Only the ayah being recited is split into word spans.
 */
import { memo, useMemo } from 'react'
import { Text, type TextStyle } from 'react-native'
import { tokenizeArabic } from '@shared/lib/reader/words'
import { useTheme } from '@/theme/theme'
import { quranFonts } from '@/theme/tokens'
import { ayahMarker } from '@/features/reader/format'
import { tajweedColor, type TajweedSeg } from '@/features/reader/tajweed'
import type { ArabicFont } from '@shared/lib/stores/reader'

export function arabicStyle(font: ArabicFont, size: number): TextStyle {
  const f = quranFonts[font] ?? quranFonts['amiri-quran']
  return { fontFamily: f.family, fontSize: size, lineHeight: Math.round(size * f.lineHeight), writingDirection: 'rtl', textAlign: 'right' }
}

export const ArabicAyah = memo(function ArabicAyah({
  ar,
  n,
  font,
  size,
  tajweed,
  word,
  center,
}: {
  ar: string
  n: number
  font: ArabicFont
  size: number
  tajweed?: TajweedSeg[] | null
  /** 1-based recited word, null when not reciting this ayah */
  word?: number | null
  center?: boolean
}) {
  const { c, dark } = useTheme()
  const tokens = useMemo(() => (word != null && !tajweed ? tokenizeArabic(ar) : null), [ar, word != null, tajweed]) // eslint-disable-line react-hooks/exhaustive-deps
  const base = arabicStyle(font, size)
  return (
    <Text style={[base, { color: c.arabic, textAlign: center ? 'center' : 'right' }]} allowFontScaling={false}>
      {tajweed
        ? tajweed.map((s, i) => (
            <Text key={i} style={s.rule ? { color: tajweedColor(s.rule, dark) } : undefined}>
              {s.text}
            </Text>
          ))
        : tokens
          ? tokens.map((tk, i) => (
              <Text key={i}>
                {i ? ' ' : ''}
                <Text style={tk.pos != null && tk.pos === word ? { color: c.wordActive, backgroundColor: c.highlight } : undefined}>{tk.text}</Text>
                {tk.waqf ? <Text style={{ color: c.gold }}>{` ${tk.waqf}`}</Text> : null}
              </Text>
            ))
          : ar.trim()}
      <Text style={{ color: c.gold }}>{ayahMarker(n)}</Text>
    </Text>
  )
})
