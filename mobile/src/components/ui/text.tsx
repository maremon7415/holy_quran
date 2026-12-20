import { Platform, Text, type TextProps, type TextStyle } from 'react-native'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { type as typeScale, type TypeVariant } from '@/theme/tokens'
import type { Palette } from '@/theme/palettes'

export type Weight = 'regular' | 'medium' | 'semi' | 'bold' | 'heavy'
export type Script = 'ui' | 'en' | 'bn' | 'ar' | 'display'
export type Tone = 'fg' | 'muted' | 'primary' | 'gold' | 'onPrimary' | 'danger' | 'accent' | 'white'

const FACES: Record<'en' | 'bn' | 'ar', Record<Weight, string>> = {
  en: { regular: 'Manrope_400Regular', medium: 'Manrope_500Medium', semi: 'Manrope_600SemiBold', bold: 'Manrope_700Bold', heavy: 'Manrope_800ExtraBold' },
  bn: { regular: 'HindSiliguri_400Regular', medium: 'HindSiliguri_500Medium', semi: 'HindSiliguri_600SemiBold', bold: 'HindSiliguri_700Bold', heavy: 'HindSiliguri_700Bold' },
  ar: { regular: 'NotoNaskhArabic_400Regular', medium: 'NotoNaskhArabic_500Medium', semi: 'NotoNaskhArabic_600SemiBold', bold: 'NotoNaskhArabic_700Bold', heavy: 'NotoNaskhArabic_700Bold' },
}

const toneColor = (c: Palette, t: Tone) =>
  ({ fg: c.foreground, muted: c.mutedForeground, primary: c.primary, gold: c.gold, onPrimary: c.primaryForeground, danger: c.destructive, accent: c.accentForeground, white: '#ffffff' })[t]

export function fontFor(script: Exclude<Script, 'ui'> | 'ui', lang: 'en' | 'bn' | 'ar', weight: Weight) {
  if (script === 'display') return lang === 'en' ? (weight === 'bold' || weight === 'heavy' ? 'Fraunces_700Bold' : 'Fraunces_600SemiBold') : FACES[lang].bold
  return FACES[script === 'ui' ? lang : script][weight]
}

export interface TxtProps extends TextProps {
  variant?: TypeVariant
  weight?: Weight
  /** which face: 'ui' follows the UI language; content passes its own script */
  script?: Script
  tone?: Tone
  center?: boolean
  color?: string
}

/**
 * Dynamic Type / font-scale caps per variant: body copy grows freely enough for accessibility, while large
 * display sizes (already big) and micro labels in tight chrome stop before they break the layout.
 */
const MAX_SCALE: Record<TypeVariant, number> = { hero: 1.3, title: 1.35, heading: 1.5, subheading: 1.6, body: 1.8, callout: 1.8, caption: 1.6, micro: 1.4 }

/**
 * Android draws custom fonts with extra top/bottom "font padding" (taller, visually off-centre text) unless it is
 * turned off. Every face is explicit per weight (fontFamily, never fontWeight), so iOS and Android render the same.
 */
const ANDROID_TEXT: TextStyle | null = Platform.OS === 'android' ? { includeFontPadding: false } : null

/** The only text component screens use. Picks a face that has the glyphs for the script. */
export function Txt({ variant = 'body', weight = 'medium', script = 'ui', tone = 'fg', center, color, style, maxFontSizeMultiplier, ...rest }: TxtProps) {
  const { c } = useTheme()
  const { lang } = useI18n()
  const sc = typeScale[variant]
  const eff = script === 'ui' ? lang : script === 'display' ? lang : script
  // Bengali and Arabic shaping need taller lines than Latin
  const lh = eff === 'bn' ? sc.lineHeight * 1.12 : eff === 'ar' ? sc.lineHeight * 1.3 : sc.lineHeight
  const s: TextStyle = {
    fontFamily: fontFor(script, lang, weight),
    fontSize: sc.fontSize,
    lineHeight: Math.round(lh),
    letterSpacing: eff === 'en' ? sc.letterSpacing : 0,
    color: color ?? toneColor(c, tone),
    textAlign: center ? 'center' : undefined,
    writingDirection: script === 'ar' ? 'rtl' : undefined,
  }
  return <Text accessibilityLanguage={script === 'ar' ? 'ar' : undefined} maxFontSizeMultiplier={maxFontSizeMultiplier ?? MAX_SCALE[variant]} {...rest} style={[s, ANDROID_TEXT, style]} />
}

/** add to a TextInput's style: same metrics fix as <Txt> (no font padding, centred caret line) on Android */
export const inputText: TextStyle | null = Platform.OS === 'android' ? { includeFontPadding: false, textAlignVertical: 'center' } : null
