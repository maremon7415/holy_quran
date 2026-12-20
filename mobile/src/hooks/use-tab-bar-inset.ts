import { Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useHasQueue } from '@/features/audio/store'

/**
 * Geometry of the Android floating tab bar (src/app/(tabs)/_layout.android.tsx). The bar floats over the tab
 * screens, so their scroll content pads its bottom with `useTabBarInset()` to stay reachable above it.
 */
export const TAB_BAR_HEIGHT = 64
/** gap between the bar and the screen's side edges */
export const TAB_BAR_SIDE = 16
/** the floating mini player's height (src/screens/player/mini-player.tsx) + its gap above the bar */
export const MINI_PLAYER_SPACE = 64 + 8

/** distance from the window bottom to the bar's bottom edge: clear of the system nav bar / gesture pill */
export const tabBarBottom = (insetBottom: number) => Math.max(insetBottom, 8) + 8

/**
 * Bottom padding for a tab screen's scroll content. iOS (NativeTabs; the system insets the scroll view) and web
 * keep the screen's own `base`; Android returns what clears the floating bar (+ the mini player when it shows).
 */
export function useTabBarInset(base = 120) {
  const insets = useSafeAreaInsets()
  const hasQueue = useHasQueue()
  if (Platform.OS !== 'android') return base
  return tabBarBottom(insets.bottom) + TAB_BAR_HEIGHT + (hasQueue ? MINI_PLAYER_SPACE : 0) + 28
}
