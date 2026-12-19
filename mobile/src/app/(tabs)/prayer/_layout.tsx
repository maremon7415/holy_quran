import { Stack } from 'expo-router'
import { useStackOptions } from '@/hooks/use-stack-options'
import { useI18n } from '@/hooks/use-i18n'

export default function Layout() {
  const o = useStackOptions()
  const { t } = useI18n()
  const sub = { headerLargeTitle: false, headerTransparent: false, headerBlurEffect: undefined } as const
  return (
    <Stack screenOptions={o}>
      <Stack.Screen name="index" options={{ title: t({ en: 'Prayer', bn: 'নামাজ', ar: 'الصلاة' }), headerShown: false }} />
      <Stack.Screen name="settings" options={{ ...sub, title: t({ en: 'Prayer settings', bn: 'নামাজ সেটিংস', ar: 'إعدادات الصلاة' }) }} />
      <Stack.Screen name="city" options={{ ...sub, title: t({ en: 'Choose location', bn: 'লোকেশন বেছে নিন', ar: 'اختر الموقع' }) }} />
      <Stack.Screen name="calendar" options={{ ...sub, title: t({ en: 'Islamic calendar', bn: 'ইসলামী ক্যালেন্ডার', ar: 'التقويم الهجري' }) }} />
    </Stack>
  )
}
