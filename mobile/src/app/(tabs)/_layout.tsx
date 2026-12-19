import { NativeTabs } from 'expo-router/native-tabs'
import { useTheme } from '@/theme/theme'
import { useI18n } from '@/hooks/use-i18n'

export default function TabsLayout() {
  const { c, dark } = useTheme()
  const { t } = useI18n()
  return (
    <NativeTabs
      tintColor={c.primary}
      iconColor={{ default: c.mutedForeground, selected: c.primary }}
      backgroundColor={dark ? c.card : c.background}
      indicatorColor={c.accent}
      labelStyle={{ default: { color: c.mutedForeground, fontFamily: 'Manrope_600SemiBold', fontSize: 11 }, selected: { color: c.primary, fontFamily: 'Manrope_700Bold', fontSize: 11 } }}
      minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Label>{t({ en: 'Today', bn: 'আজ', ar: 'اليوم' })}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'sun.horizon', selected: 'sun.horizon.fill' }} md="wb_twilight" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="quran">
        <NativeTabs.Trigger.Label>{t({ en: 'Quran', bn: 'কুরআন', ar: 'القرآن' })}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="prayer">
        <NativeTabs.Trigger.Label>{t({ en: 'Prayer', bn: 'নামাজ', ar: 'الصلاة' })}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'moon.stars', selected: 'moon.stars.fill' }} md="mosque" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="journey">
        <NativeTabs.Trigger.Label>{t({ en: 'Journey', bn: 'যাত্রা', ar: 'رحلتي' })}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'chart.line.uptrend.xyaxis', selected: 'chart.line.uptrend.xyaxis' }} md="insights" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="more">
        <NativeTabs.Trigger.Label>{t({ en: 'More', bn: 'আরও', ar: 'المزيد' })}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }} md="apps" />
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
