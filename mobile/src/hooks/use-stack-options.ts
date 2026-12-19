import { Platform } from 'react-native'
import type { NativeStackNavigationOptions } from 'expo-router'
import { useTheme } from '@/theme/theme'

/** Native stack options every tab uses: iOS large titles over a blurred bar, themed Android bar. */
export function useStackOptions(): NativeStackNavigationOptions {
  const { c, dark } = useTheme()
  return {
    headerLargeTitle: Platform.OS === 'ios',
    headerTransparent: Platform.OS === 'ios',
    headerBlurEffect: Platform.OS === 'ios' ? (dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight') : undefined,
    headerLargeTitleShadowVisible: false,
    headerShadowVisible: false,
    headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: c.background },
    headerLargeStyle: { backgroundColor: 'transparent' },
    headerTintColor: c.primary,
    headerTitleStyle: { fontFamily: 'Manrope_700Bold', color: c.foreground },
    headerLargeTitleStyle: { fontFamily: 'Fraunces_700Bold', color: c.foreground },
    contentStyle: { backgroundColor: c.background },
    headerBackButtonDisplayMode: 'minimal',
  }
}
