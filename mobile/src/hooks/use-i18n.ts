/**
 * i18n for the app. Language lives in the web's `useAppStore` (persisted as `quran-store`)
 * so the choice syncs with noorquran.io. Strings are inline triples like the web:
 *   const { t } = useI18n(); t({ en: 'Read', bn: 'পড়ুন', ar: 'اقرأ' })
 */
import { useCallback } from 'react'
import { useAppStore } from '@shared/lib/store'
import { pick, type Lang, type Tr } from '@shared/lib/i18n/t'
import { digits } from '@/lib/format'

export function useLang(): Lang {
  return useAppStore((s) => s.language) as Lang
}

export function useI18n() {
  const lang = useLang()
  const t = useCallback(<T = string,>(v: Tr<T>) => pick(lang, v), [lang])
  /** localised digits: Bangla, Arabic-Indic or Latin, so they match the Hijri date, the clock times and the ayah markers */
  const n = useCallback((x: number | string) => digits(x, lang), [lang])
  return { lang, t, n, rtl: lang === 'ar' }
}

/** text font for the UI language (Bangla needs a Bengali face; Manrope has no Bengali glyphs) */
export function uiFont(lang: Lang, weight: 'regular' | 'medium' | 'semi' | 'bold' = 'medium') {
  if (lang === 'bn') return { regular: 'HindSiliguri_400Regular', medium: 'HindSiliguri_500Medium', semi: 'HindSiliguri_600SemiBold', bold: 'HindSiliguri_700Bold' }[weight]
  if (lang === 'ar') return { regular: 'NotoNaskhArabic_400Regular', medium: 'NotoNaskhArabic_500Medium', semi: 'NotoNaskhArabic_600SemiBold', bold: 'NotoNaskhArabic_700Bold' }[weight]
  return { regular: 'Manrope_400Regular', medium: 'Manrope_500Medium', semi: 'Manrope_600SemiBold', bold: 'Manrope_700Bold' }[weight]
}
