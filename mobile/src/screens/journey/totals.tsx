import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Card, Icon, PressCard, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useNarrow } from '@/hooks/use-narrow'
import { gutter, space, stagger } from '@/theme/tokens'
import type { Tr } from '@shared/lib/i18n/t'

interface Tile {
  icon: IconName
  value: string
  label: Tr
  href?: string
}

export function Totals({ totalVerses, completed, bookmarks, hifzKnown, khatams, longest }: { longest: number; totalVerses: number; completed: number; bookmarks: number; hifzKnown: number; khatams: number }) {
  const { t, n } = useI18n()
  const narrow = useNarrow()
  const tiles: Tile[] = [
    { icon: 'read', value: n(totalVerses.toLocaleString('en-US')), label: { en: 'Ayahs read', bn: 'আয়াত পড়া', ar: 'آيات مقروءة' } },
    { icon: 'crescent', value: `${n(completed)}/${n(114)}`, label: { en: 'Surahs completed', bn: 'সূরা সম্পন্ন', ar: 'سور مكتملة' } },
    { icon: 'hifz', value: n(hifzKnown), label: { en: 'Ayahs memorised', bn: 'আয়াত মুখস্থ', ar: 'آيات محفوظة' }, href: '/hifz' },
    { icon: 'bookmark', value: n(bookmarks), label: { en: 'Bookmarks', bn: 'বুকমার্ক', ar: 'العلامات' }, href: '/saved' },
    { icon: 'streak', value: n(longest), label: { en: 'Best streak', bn: 'সর্বোচ্চ ধারা', ar: 'أطول مواظبة' } },
    { icon: 'khatam', value: n(khatams), label: { en: 'Khatams', bn: 'খতম', ar: 'الختمات' } },
  ]
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, paddingHorizontal: gutter }}>
      {tiles.map((x, i) => {
        const body = (
          <View style={narrow ? { gap: space.xs } : { flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name={x.icon} size={34} />
            <View style={narrow ? undefined : { flex: 1 }}>
              <Txt variant="subheading" script="display" weight="bold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontVariant: ['tabular-nums'] }}>
                {x.value}
              </Txt>
              <Txt variant="micro" tone="muted" numberOfLines={3} style={{ letterSpacing: 0 }}>
                {t(x.label)}
              </Txt>
            </View>
          </View>
        )
        const style = { width: '100%' as const }
        return (
          <Animated.View key={x.icon} entering={FadeInDown.springify().damping(22).delay(100 + stagger(i, 45))} style={{ width: '47.5%', flexGrow: 1 }}>
            {x.href ? (
              <PressCard pad={space.md} style={style} accessibilityLabel={`${t(x.label)}: ${x.value}`} onPress={() => router.push(x.href as never)}>
                {body}
              </PressCard>
            ) : (
              <Card pad={space.md} style={style} accessible accessibilityLabel={`${t(x.label)}: ${x.value}`}>
                {body}
              </Card>
            )}
          </Animated.View>
        )
      })}
    </View>
  )
}
