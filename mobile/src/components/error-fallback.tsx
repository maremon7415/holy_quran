import { useEffect } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, StateView } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { ThemeProvider, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

type Props = { error: Error; retry: () => Promise<void> }

/**
 * expo-router `ErrorBoundary` fallback: calm, on-brand, always offers a way forward. The root boundary renders in
 * place of the root layout (outside its ThemeProvider), so it brings its own provider to honour dark mode / palette.
 */
export function ErrorFallback(props: Props) {
  return (
    <ThemeProvider>
      <Fallback {...props} />
    </ThemeProvider>
  )
}

function Fallback({ error, retry }: Props) {
  const { c } = useTheme()
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  // an error during launch must not stay hidden behind the splash
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {})
  }, [])
  if (__DEV__) console.warn('[ErrorBoundary]', error)
  return (
    <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <StateView
        icon="lantern"
        title={t({ en: 'Something went wrong', bn: 'কিছু একটা ভুল হয়েছে', ar: 'حدث خطأ ما' })}
        body={t({ en: 'This screen hit a problem. Your bookmarks and progress are safe — try again, or head back home.', bn: 'এই স্ক্রিনে সমস্যা হয়েছে। আপনার বুকমার্ক ও অগ্রগতি নিরাপদ — আবার চেষ্টা করুন বা হোমে ফিরে যান।', ar: 'واجهت هذه الشاشة مشكلة. علاماتك وتقدّمك في أمان — حاول مجددًا أو عد إلى الرئيسية.' })}
        action={t({ en: 'Try again', bn: 'আবার চেষ্টা করুন', ar: 'حاول مجددًا' })}
        onAction={() => {
          retry().catch(() => {})
        }}
      />
      <Button kind="ghost" size="sm" label={t({ en: 'Go home', bn: 'হোমে যান', ar: 'الرئيسية' })} onPress={() => router.replace('/')} style={{ marginTop: space.sm }} />
    </View>
  )
}
