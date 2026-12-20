import { useEffect } from 'react'
import { Platform, View } from 'react-native'
import { NativeTabs } from 'expo-router/native-tabs'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/theme'
import { useI18n, uiFont } from '@/hooks/use-i18n'
import { ensureAudioEngine } from '@/features/audio/engine'
import { useHasQueue } from '@/features/audio/store'
import { MiniPlayer, miniEnter, miniExit } from '@/screens/player/mini-player'

/**
 * iOS tabs (Android: _layout.android.tsx, web: _layout.web.tsx).
 * iOS 26+ hosts the mini player in the Liquid Glass tab bar accessory; elsewhere it floats above the bar. */
const ACCESSORY = Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 26

function AccessoryPlayer() {
  const placement = NativeTabs.BottomAccessory.usePlacement()
  return <MiniPlayer variant={placement} />
}

function FloatingPlayer() {
  const has = useHasQueue()
  const insets = useSafeAreaInsets()
  if (!has) return null
  // the classic iOS bar is 49pt + home indicator (Android has its own floating bar: _layout.android.tsx)
  const bottom = insets.bottom + 49 + 8
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom }}>
      <Animated.View entering={miniEnter} exiting={miniExit}>
        <MiniPlayer />
      </Animated.View>
    </View>
  )
}

export default function TabsLayout() {
  const has = useHasQueue()
  useEffect(() => {
    ensureAudioEngine()
  }, [])
  if (ACCESSORY) return <Tabs accessory={has} />
  return (
    <View style={{ flex: 1 }}>
      <Tabs accessory={false} />
      <FloatingPlayer />
    </View>
  )
}

function Tabs({ accessory }: { accessory: boolean }) {
  const { c, dark } = useTheme()
  const { t, lang } = useI18n()
  return (
    <NativeTabs
      tintColor={c.primary}
      iconColor={{ default: c.mutedForeground, selected: c.primary }}
      backgroundColor={dark ? c.card : c.background}
      indicatorColor={c.accent}
      labelStyle={{ default: { color: c.mutedForeground, fontFamily: uiFont(lang, 'semi'), fontSize: 11 }, selected: { color: c.primary, fontFamily: uiFont(lang, 'bold'), fontSize: 11 } }}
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
      {accessory ? (
        <NativeTabs.BottomAccessory>
          <AccessoryPlayer />
        </NativeTabs.BottomAccessory>
      ) : null}
    </NativeTabs>
  )
}
