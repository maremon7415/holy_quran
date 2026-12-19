import { Text, type TextProps, type TextStyle } from 'react-native'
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

/** The only text component screens use. Picks a face that has the glyphs for the script. */
export function Txt({ variant = 'body', weight = 'medium', script = 'ui', tone = 'fg', center, color, style, ...rest }: TxtProps) {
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
  return <Text {...rest} style={[s, style]} />
}
