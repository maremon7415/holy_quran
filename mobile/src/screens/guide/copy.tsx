/** Guide text: picks the face for the language a string is really written in, and follows the reader's text size. */
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import type { Sourced } from '@shared/data/guide/types'
import { parseGuideRef, type GuideRef } from '@shared/lib/guide/refs'
import { refLabelFor } from '@shared/lib/i18n/quran'
import { effectiveComfort } from '@shared/lib/reader/comfort'
import { useReader } from '@shared/lib/stores/reader'
import { Txt, type Script, type Tone, type TxtProps } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

/** guide strings; a missing language falls back to English */
export interface L { en: string; bn?: string; ar?: string }

/** Long copy exists in English and Bangla only, so the Arabic UI falls back to English and must use a Latin face. */
export const scriptOf = (lang: 'en' | 'bn' | 'ar', v: L): 'en' | 'bn' | 'ar' => (v[lang] ? lang : 'en')

/** Text sizes from the reader's own settings (font size, line spacing, easy-read). */
export function useGuideType() {
  const arabicSize = useReader((s) => s.arabicSize)
  const transSize = useReader((s) => s.transSize)
  const lineSpacing = useReader((s) => s.lineSpacing)
  const easyRead = useReader((s) => s.easyRead)
  const e = effectiveComfort({ arabicSize, transSize, lineSpacing, easyRead })
  return { body: e.transSize, arabic: Math.min(52, Math.max(22, Math.round(e.arabicSize * 0.82))), line: e.lineScale }
}

const LEAD = { en: 1.55, bn: 1.65, ar: 1.8 } as const

/** Running text. `d` = size relative to the reader's body size. */
export function Copy({ v, d = 0, tone = 'fg', children, style, ...rest }: Omit<TxtProps, 'children' | 'script' | 'variant'> & { v: L; d?: number; tone?: Tone; children?: ReactNode }) {
  const { t, lang } = useI18n()
  const { body, line } = useGuideType()
  const s = scriptOf(lang, v)
  const size = body + d
  return (
    <Txt variant="body" script={s} tone={tone} {...rest} style={[{ fontSize: size, lineHeight: Math.round(size * LEAD[s] * line) }, s === 'ar' && { writingDirection: 'rtl' }, style]}>
      {t(v)}
      {children}
    </Txt>
  )
}

/** Short text (titles, labels) at a fixed step of the type scale. */
export function Say({ v, display, ...rest }: Omit<TxtProps, 'children' | 'script'> & { v: L; display?: boolean }) {
  const { t, lang } = useI18n()
  const s = scriptOf(lang, v)
  const script: Script = display && s === lang ? 'display' : s
  return (
    <Txt script={script} {...rest}>
      {t(v)}
    </Txt>
  )
}

function gradeNote(r: GuideRef): L | null {
  if (r.kind !== 'hadith') return null
  if (r.disputed) return r.grade === 'hasan' ? { en: 'hasan, chain debated', bn: 'হাসান, সনদে মতভেদ', ar: 'حسن، وفي سنده خلاف' } : { en: 'chain debated', bn: 'সনদে মতভেদ', ar: 'في سنده خلاف' }
  return r.grade === 'hasan' ? { en: 'hasan', bn: 'হাসান', ar: 'حسن' } : null
}

export function openRef(r: GuideRef) {
  haptic.select()
  if (r.kind === 'quran') router.push({ pathname: '/surah/[id]', params: { id: String(r.surah), ayah: String(r.from) } })
  else router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: r.collection, number: String(r.number) } })
}

/** Where a statement comes from: each source opens in the app. Same wording and gradings as the website. */
export function Sources({ refs, basis, style }: Sourced & { style?: TxtProps['style'] }) {
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const parsed = (refs ?? []).flatMap((r) => parseGuideRef(r) ?? [])
  if (!parsed.length && !basis) return null
  const quiet = { fontSize: 13, lineHeight: lang === 'ar' ? 24 : 20 }
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md }, style as object]}>
      {parsed.map((r, i) => {
        const label = r.kind === 'quran' ? n(refLabelFor(lang, r.ref)) : `${t(r.name)} ${n(r.number)}`
        const grade = gradeNote(r)
        return (
          <Pressable
            key={i}
            onPress={() => openRef(r)}
            hitSlop={{ top: 8, bottom: 8, left: 5, right: 5 }}
            accessibilityRole="link"
            accessibilityLabel={`${t({ en: 'Source', bn: 'সূত্র', ar: 'المصدر' })}: ${label}${grade ? `, ${t(grade)}` : ''}`}
            style={({ pressed }) => ({ paddingVertical: 5, opacity: pressed ? 0.5 : 1 })}>
            <Txt variant="caption" weight="semi" tone="primary" style={[quiet, { textDecorationLine: 'underline', textDecorationColor: c.border }]}>
              {label}
              {grade ? (
                <Txt variant="caption" tone="muted" style={[quiet, { textDecorationLine: 'none' }]}>
                  {` (${t(grade)})`}
                </Txt>
              ) : null}
            </Txt>
          </Pressable>
        )
      })}
      {basis ? (
        <Txt variant="caption" tone="muted" style={[quiet, { paddingVertical: 5 }]}>
          {t(basis === 'school' ? { en: 'Position of the scholars', bn: 'ফকীহদের সিদ্ধান্ত', ar: 'قول الفقهاء' } : { en: 'Practical advice', bn: 'ব্যবহারিক পরামর্শ', ar: 'نصيحة عملية' })}
        </Txt>
      ) : null}
    </View>
  )
}
