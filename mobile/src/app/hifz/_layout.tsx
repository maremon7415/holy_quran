import { Platform } from 'react-native'
import { Stack } from 'expo-router'
import { useNestedStackOptions } from '@/hooks/use-stack-options'
import { useI18n } from '@/hooks/use-i18n'
export { ErrorFallback as ErrorBoundary } from '@/components/error-fallback'

export default function Layout() {
  const o = useNestedStackOptions()
  const { t } = useI18n()
  return (
    <Stack screenOptions={o}>
      <Stack.Screen name="index" options={{ title: t({ en: 'Hifz', bn: 'হিফজ', ar: 'الحفظ' }) }} />
      <Stack.Screen name="review" options={{ headerShown: false, gestureEnabled: false, animation: Platform.OS === 'ios' ? 'slide_from_bottom' : 'fade_from_bottom' }} />
    </Stack>
  )
}
