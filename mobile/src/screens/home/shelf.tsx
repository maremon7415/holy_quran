import { View } from 'react-native'
import { router } from 'expo-router'
import { Icon, PressCard, Txt, type IconName } from '@/components/ui'
import { gutter, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import type { Tr } from '@shared/lib/i18n/t'

const ITEMS: { icon: IconName; title: Tr; sub: Tr; href: string }[] = [
  { icon: 'read', title: { en: 'Mushaf', bn: 'মুসহাফ', ar: 'المصحف' }, sub: { en: 'Turn the pages like a book', bn: 'বইয়ের মতো পাতা উল্টে পড়ুন', ar: 'قلّب صفحاته بيدك' }, href: '/mushaf' },
  { icon: 'mosque', title: { en: 'Muslim guide', bn: 'মুসলিম গাইড', ar: 'دليل المسلم' }, sub: { en: 'Prayer, fasting, Hajj and more', bn: 'নামাজ, রোজা, হজ ও আরও', ar: 'الصلاة والصيام والحج وغيرها' }, href: '/guide' },
]

/** The two "books" of the app side by side on Home: the mushaf and the guide. */
export function Shelf() {
  const { t } = useI18n()
  return (
    <View style={{ flexDirection: 'row', gap: space.md, marginHorizontal: gutter, marginTop: space.md }}>
      {ITEMS.map((x) => (
        <PressCard key={x.href} onPress={() => router.push(x.href as never)} accessibilityLabel={`${t(x.title)}. ${t(x.sub)}`} style={{ flex: 1 }}>
          <Icon name={x.icon} size={38} />
          <Txt variant="subheading" weight="bold" style={{ marginTop: space.sm }}>{t(x.title)}</Txt>
          <Txt variant="caption" tone="muted">{t(x.sub)}</Txt>
        </PressCard>
      ))}
    </View>
  )
}
