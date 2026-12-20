import { memo } from 'react'
import { View } from 'react-native'
import { getJuzName } from '@shared/lib/reader/juz'
import { Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'

/** Marks where a new juz begins inside a surah (e.g. 2:142 → Juz 2). */
export const JuzDivider = memo(function JuzDivider({ j }: { j: number }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const name = getJuzName(j)
  return (
    <View accessibilityRole="header" style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: gutter, paddingTop: space.lg, paddingBottom: space.sm }}>
      <View style={{ flex: 1, height: 1, backgroundColor: c.gold, opacity: 0.35 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, height: 30, borderRadius: radius.pill, backgroundColor: c.goldSoft }}>
        <Txt variant="caption" weight="bold" tone="gold">
          {t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {n(j)}
        </Txt>
        <Txt script="ar" color={c.gold} style={{ fontFamily: 'Amiri_700Bold', fontSize: 15, lineHeight: 30 }}>
          {lang === 'ar' ? '' : name?.ar}
        </Txt>
      </View>
      <View style={{ flex: 1, height: 1, backgroundColor: c.gold, opacity: 0.35 }} />
    </View>
  )
})
