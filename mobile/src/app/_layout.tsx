import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { View, Platform } from 'react-native'
import { Stack, router, usePathname, ThemeProvider as NavThemeProvider, DarkTheme, DefaultTheme } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import { StatusBar } from 'expo-status-bar'
import { loadAsync, useFonts } from 'expo-font'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { ThemeProvider, useTheme } from '@/theme/theme'
import { appFonts, launchFonts } from '@/theme/fonts'
import { QuranDbProvider } from '@/data/quran-db'
import { useI18n } from '@/hooks/use-i18n'
import { SOFT_EDGE } from '@/hooks/use-stack-options'
import { useAppSettings } from '@/stores/app-settings'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/query-client'
import { initSync } from '@/features/sync'
import { useAppStore } from '@shared/lib/store'
import { useReader } from '@shared/lib/stores/reader'
import { trackPlanReading } from '@shared/lib/stores/plans'
import { NativeExtras } from '@/features/native/native-extras'
// defines the periodic widget / countdown refresh task at bundle load (required by expo-task-manager)
import '@/features/native/background'
export { ErrorFallback as ErrorBoundary } from '@/components/error-fallback'

SplashScreen.preventAutoHideAsync().catch(() => {})
SplashScreen.setOptions({ duration: 280, fade: true })

export const unstable_settings = { anchor: '(tabs)' }

function Shell() {
  const t = useTheme()
  const { c } = t
  const { t: tr } = useI18n()
  const onboarded = useAppSettings((s) => s.onboarded)
  // first launch (or "show welcome tour again"): always land on onboarding, whatever route was requested
  const pathname = usePathname()
  const pathRef = useRef(pathname)
  useLayoutEffect(() => {
    pathRef.current = pathname
  }, [pathname])
  useEffect(() => {
    if (onboarded) return
    // after the navigator has settled (the protected anchor/route fallback runs first)
    const id = setTimeout(() => {
      if (pathRef.current !== '/onboarding') router.replace('/onboarding')
    }, 400)
    return () => clearTimeout(id)
  }, [onboarded])
  useEffect(() => {
    // account + cloud sync with the website (no-op until the user signs in)
    initSync().catch(() => {})
  }, [])
  useEffect(() => trackPlanReading(), []) // ticks reading-plan portions off from what the reader records
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.background).catch(() => {})
  }, [c.background])
  const nav = {
    ...(t.dark ? DarkTheme : DefaultTheme),
    dark: t.dark,
    colors: { ...(t.dark ? DarkTheme : DefaultTheme).colors, primary: c.primary, background: c.background, card: c.card, text: c.foreground, border: c.border, notification: c.gold },
  }
  return (
    <NavThemeProvider value={nav}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <QuranDbProvider fallback={<View style={{ flex: 1, backgroundColor: c.background }} />}>
        <FirstFrame />
        <NativeExtras />
        <Stack screenOptions={{ contentStyle: { backgroundColor: c.background }, headerShadowVisible: false, headerTintColor: c.primary, headerTitleStyle: { fontFamily: 'Manrope_700Bold', color: c.foreground } }}>
          <Stack.Protected guard={!onboarded}>
            <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade', gestureEnabled: false }} />
          </Stack.Protected>
          <Stack.Protected guard={onboarded}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="(content)" options={{ headerShown: false }} />
            <Stack.Screen name="surah/[id]" options={{ headerShown: false, animation: Platform.OS === 'ios' ? 'default' : 'fade_from_bottom' }} />
            <Stack.Screen name="hifz" options={{ headerShown: false }} />
            <Stack.Screen name="mushaf" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="juz/[n]" options={{ headerShown: false }} />
            <Stack.Screen name="listen" options={{ headerShown: false }} />
            <Stack.Screen name="player" options={{ presentation: 'modal', headerShown: false }} />
            <Stack.Screen name="tafsir/[ref]" options={{ presentation: 'modal', headerShown: false }} />
            <Stack.Screen name="qibla" options={{ headerShown: false }} />
            <Stack.Screen name="settings" options={{ presentation: 'modal', scrollEdgeEffects: SOFT_EDGE, title: tr({ en: 'Settings', bn: 'সেটিংস', ar: 'الإعدادات' }) }} />
          </Stack.Protected>
        </Stack>
      </QuranDbProvider>
    </NavThemeProvider>
  )
}

/** Mounted next to the navigator, once the database is open: the splash hides on real content, not on an empty page. */
function FirstFrame() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {})
    // the remaining faces (other Quran fonts, Arabic UI): ready before anyone can reach a screen that uses them
    loadAsync(appFonts).catch(() => {})
  }, [])
  return null
}

export default function RootLayout() {
  const [fonts] = useState(() => launchFonts({ lang: useAppStore.getState().language, quranFont: useReader.getState().arabicFont, onboarded: useAppSettings.getState().onboarded }))
  const [loaded, error] = useFonts(fonts)
  useEffect(() => {
    // never leave anyone on the splash if something above stalls
    const id = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 8000)
    return () => clearTimeout(id)
  }, [])
  // the database opens while the fonts load (Shell's provider picks up the same connection)
  if (!loaded && !error) return <QuranDbProvider fallback={null}>{null}</QuranDbProvider>
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <Shell />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
