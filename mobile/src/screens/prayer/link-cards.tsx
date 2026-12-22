import { View } from 'react-native'
import { router, type Href } from 'expo-router'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Icon, PressCard, Txt, type IconName } from '@/components/ui'
import { gutter, space, stagger } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { Tile } from './bits'

/** Qibla · Calendar · Settings shortcuts under the prayer list */
export function LinkCards() {
  const { t } = useI18n()
  const items: { icon: IconName; href: Href; title: string; sub: string }[] = [
    { icon: 'qibla', href: '/qibla', title: t({ en: 'Qibla compass', bn: 'কিবলা কম্পাস', ar: 'بوصلة القبلة' }), sub: t({ en: 'Find the direction of the Kaaba', bn: 'কাবার দিক খুঁজুন', ar: 'اتجاه الكعبة' }) },
    { icon: 'calendar', href: '/prayer/calendar', title: t({ en: 'Islamic calendar', bn: 'ইসলামী ক্যালেন্ডার', ar: 'التقويم الهجري' }), sub: t({ en: 'Hijri dates, Ramadan, Eid & more', bn: 'হিজরি তারিখ, রমজান, ঈদ ও আরও', ar: 'التاريخ الهجري ورمضان والأعياد' }) },
    { icon: 'settings', href: '/prayer/settings', title: t({ en: 'Calculation & reminders', bn: 'হিসাব ও রিমাইন্ডার', ar: 'الحساب والتذكيرات' }), sub: t({ en: 'Method, madhab, Hijri date, azan', bn: 'পদ্ধতি, মাযহাব, হিজরি তারিখ, আযান', ar: 'الطريقة والمذهب والتاريخ الهجري والأذان' }) },
  ]
  return (
    <View style={{ paddingHorizontal: gutter, gap: space.sm, marginTop: space.xl }}>
      {items.map((it, i) => (
        <Animated.View key={it.title} entering={FadeInDown.springify().damping(22).delay(stagger(i, 60))}>
          <PressCard onPress={() => router.push(it.href)} haptics="select" accessibilityLabel={it.title} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Tile>
              <Icon name={it.icon} size={28} />
            </Tile>
            <View style={{ flex: 1 }}>
              <Txt variant="subheading" weight="bold">
                {it.title}
              </Txt>
              <Txt variant="caption" tone="muted">
                {it.sub}
              </Txt>
            </View>
          </PressCard>
        </Animated.View>
      ))}
    </View>
  )
}
