import { Platform } from 'react-native'
import { Stack } from 'expo-router'
import { useStackOptions } from '@/hooks/use-stack-options'
import { uiFont, useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'

/**
 * iOS: native large title (Fraunces has no Bangla/Arabic glyphs, so Bangla/Arabic titles use the matching UI face, in
 * the large and the collapsed state). Web preview + Android draw their own large title inside the screen (the stack's
 * large title is iOS-only), so the small bar title is hidden there to avoid a double heading.
 */
export default function Layout() {
  const o = useStackOptions()
  const { t, lang } = useI18n()
  const { c } = useTheme()
  const native = lang === 'en' ? null : uiFont(lang, 'bold')
  return (
    <Stack screenOptions={{ ...o, ...(native ? { headerTitleStyle: { fontFamily: native, color: c.foreground }, headerLargeTitleStyle: { fontFamily: native, color: c.foreground, fontSize: 34 } } : null) }}>
      <Stack.Screen name="index" options={{ title: t(TITLE), headerShown: Platform.OS === 'ios' }} />
    </Stack>
  )
}

const TITLE = { en: 'More', bn: 'আরও', ar: 'المزيد' }
