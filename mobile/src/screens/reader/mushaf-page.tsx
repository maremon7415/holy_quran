/**
 * Reading (mushaf-like) mode: the Arabic of one Madani page flows as a single justified paragraph
 * inside a gilded frame, ayah markers inline. Tap toggles the chrome; long-press an ayah for its
 * actions; the recited ayah is tinted (only the page that contains it re-renders).
 */
import { memo } from 'react'
import { Text, View } from 'react-native'
import { useShallow } from 'zustand/react/shallow'
import { useReader } from '@shared/lib/stores/reader'
import { toArabicDigits } from '@shared/lib/quran/chapters'
import { Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import type { VerseRow } from '@/data/quran-db'
import { usePlayer } from '@/features/audio/store'
import { useReaderUi } from '@/features/reader/ui-store'
import { ayahMarker } from '@/features/reader/format'
import { arabicStyle } from './arabic-text'
import { effectiveComfort } from '@shared/lib/reader/comfort'

export const MushafPage = memo(function MushafPage({ page, verses, onTap }: { page: number; verses: VerseRow[]; onTap: () => void }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const p = useReader(useShallow((s) => ({ font: s.arabicFont, size: s.arabicSize, spacing: s.lineSpacing, easy: s.easyRead })))
  const keys = verses.map((v) => `${v.s}:${v.a}`)
  // one primitive per page: which of *my* ayahs is recited (string compare → no re-render for others)
  const cur = usePlayer((s) => (s.status !== 'idle' && s.currentKey && keys.includes(s.currentKey) ? s.currentKey : null))
  const flash = useReaderUi((s) => (s.flash && keys.includes(s.flash) ? s.flash : null))
  const cf = effectiveComfort({ arabicSize: p.size, transSize: 0, lineSpacing: p.spacing, easyRead: p.easy })
  const base = arabicStyle(p.font, cf.arabicSize, cf.lineScale)
  const first = verses[0]
  return (
    <View style={{ paddingHorizontal: gutter - space.xs, paddingVertical: space.sm }}>
      <View style={{ borderRadius: radius.xxl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, padding: 5 }}>
        <View style={{ borderRadius: radius.xxl - 5, borderCurve: 'continuous', borderWidth: 1, borderColor: c.gold, opacity: 1, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.lg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.xs }}>
            <Txt variant="micro" weight="bold" tone="gold">
              {t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {n(first.j)}
            </Txt>
            <Txt variant="micro" weight="bold" tone="muted">
              {t({ en: 'Hizb', bn: 'হিযব', ar: 'الحزب' })} {n(first.h)}
            </Txt>
          </View>
          <Text accessibilityLanguage="ar" style={[base, { color: c.arabic, textAlign: 'justify' }]} allowFontScaling={false} onPress={onTap} suppressHighlighting>
            {verses.map((v) => {
              const k = `${v.s}:${v.a}`
              const on = k === cur
              const glow = k === flash
              return (
                <Text
                  key={k}
                  onLongPress={() => {
                    haptic.firm()
                    useReaderUi.getState().set({ actions: v })
                  }}
                  onPress={onTap}
                  suppressHighlighting
                  style={on ? { color: c.primary, backgroundColor: c.highlight } : glow ? { backgroundColor: c.goldSoft } : undefined}>
                  {v.ar.trim()}
                  <Text style={{ color: c.gold }}>{ayahMarker(v.a)}</Text>
                  {' '}
                </Text>
              )
            })}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, marginTop: space.md }}>
            <View style={{ height: 1, width: 36, backgroundColor: c.gold, opacity: 0.4 }} />
            <Txt variant="caption" weight="bold" tone="gold" script="ar" style={{ fontFamily: 'Amiri_700Bold' }}>
              {toArabicDigits(page)}
            </Txt>
            <View style={{ height: 1, width: 36, backgroundColor: c.gold, opacity: 0.4 }} />
          </View>
        </View>
      </View>
    </View>
  )
})
