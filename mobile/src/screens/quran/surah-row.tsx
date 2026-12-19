import { memo } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { PressableScale, Txt } from '@/components/ui'
import { StarBadge } from '@/components/star-badge'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import type { ChapterLite } from '@shared/lib/quran/types'
import type { Lang } from '@shared/lib/i18n/t'

const place = { makkah: { en: 'Meccan', bn: 'মাক্কী', ar: 'مكية' }, madinah: { en: 'Medinan', bn: 'মাদানী', ar: 'مدنية' } }

export const SurahRow = memo(function SurahRow({ ch, lang, n, active }: { ch: ChapterLite; lang: Lang; n: (x: number) => string; active?: boolean }) {
  const { c } = useTheme()
  const name = lang === 'bn' ? `${ch.nameSimple}` : ch.nameSimple
  const meaning = lang === 'bn' ? ch.nameBn : ch.meaning
  const ayahs = { en: `${ch.versesCount} ayahs`, bn: `${n(ch.versesCount)} আয়াত`, ar: `${ch.versesCount} آية` }[lang]
  return (
    <PressableScale
      haptics={false}
      scaleTo={0.985}
      onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(ch.id) } })}
      accessibilityLabel={`${ch.id}. ${ch.nameSimple}, ${meaning}`}
      style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: gutter, paddingVertical: space.md, gap: space.md }}>
      <StarBadge label={n(ch.id)} active={active} />
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="subheading" weight="bold" script="en" numberOfLines={1}>
          {name}
        </Txt>
        <Txt variant="caption" tone="muted" numberOfLines={1}>
          {meaning} · {place[ch.revelationPlace as 'makkah' | 'madinah'][lang]} · {ayahs}
        </Txt>
      </View>
      <Txt script="ar" style={{ fontFamily: 'Amiri_700Bold', fontSize: 22, lineHeight: 34, color: c.gold }}>
        {ch.nameArabic}
      </Txt>
    </PressableScale>
  )
})
