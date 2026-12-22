import { Platform } from 'react-native'
import type { NativeStackNavigationOptions } from 'expo-router'
import { liquidGlass } from '@/components/ui/glass'
import { HeaderBackButton } from '@/components/ui/header-back-button'
import { useTheme } from '@/theme/theme'
import { createElement } from 'react'

/**
 * Native stack options every tab uses. The header always shares the app background, so the status bar area
 * (clock / wifi / battery) sits on the app's own surface: iOS 26 = fully transparent bar (system scroll-edge effect +
 * Liquid Glass bar buttons), older iOS = opaque bar painted with the app background (no grey chrome), Android = the
 * same flat background with no shadow.
 */
export function useStackOptions(): NativeStackNavigationOptions {
  const { c } = useTheme()
  const ios = Platform.OS === 'ios'
  return {
    headerLargeTitle: ios,
    headerTransparent: liquidGlass,
    headerBlurEffect: undefined,
    headerLargeTitleShadowVisible: false,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: liquidGlass ? 'transparent' : c.background },
    headerLargeStyle: { backgroundColor: liquidGlass ? 'transparent' : c.background },
    headerTintColor: c.primary,
    headerTitleStyle: { fontFamily: 'Manrope_700Bold', color: c.foreground },
    headerLargeTitleStyle: { fontFamily: 'Fraunces_700Bold', color: c.foreground },
    contentStyle: { backgroundColor: c.background },
    headerBackButtonDisplayMode: 'minimal',
    scrollEdgeEffects: SOFT_EDGE,
  }
}

/**
 * iOS 26: one soft blur over the status bar and the bar, no dividing line. Screens without a header swap it for
 * `<TopEdge>` (components/ui/top-edge.tsx), which is drawn to match.
 */
export const SOFT_EDGE = { top: 'soft' } as const

/** Overrides for pushed detail screens: small inline title, same background treatment. */
export function useDetailOptions(): NativeStackNavigationOptions {
  const { c } = useTheme()
  return { headerLargeTitle: false, headerTransparent: liquidGlass, headerBlurEffect: undefined, headerStyle: { backgroundColor: liquidGlass ? 'transparent' : c.background } }
}

type NavLike = { getState: () => { index: number }; getParent: () => { canGoBack: () => boolean } | undefined }

/**
 * screenOptions for a stack nested in the root stack: its first screen is the stack's root, so the native header
 * shows no back button. Add an explicit one there when the parent navigator has somewhere to go back to.
 */
export function useNestedStackOptions() {
  const base = useStackOptions()
  return ({ navigation }: { navigation: NavLike }): NativeStackNavigationOptions => {
    const first = navigation.getState().index === 0 && !!navigation.getParent()?.canGoBack()
    return first ? { ...base, headerLeft: () => createElement(HeaderBackButton) } : base
  }
}
