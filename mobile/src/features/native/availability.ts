/**
 * Which native extras exist in this binary. Widgets, the Live Activity, the Android countdown module,
 * App Intents and quick actions are only compiled into a development / store build (config plugins +
 * inline modules) — Expo Go and the web preview have none of them, so every caller checks here first
 * and quietly does nothing when a module is missing.
 */
import { Platform } from 'react-native'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { requireOptionalNativeModule } from 'expo'

export const isNativeOS = Platform.OS === 'ios' || Platform.OS === 'android'
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient

const cache = new Map<string, boolean>()

/** true when the native module `name` is linked into this binary (never in Expo Go or on web) */
export function hasNativeModule(name: string): boolean {
  if (!isNativeOS || isExpoGo) return false
  const hit = cache.get(name)
  if (hit != null) return hit
  let ok = false
  try {
    ok = requireOptionalNativeModule(name) != null
  } catch {
    ok = false
  }
  cache.set(name, ok)
  return ok
}

/** home-screen widgets (iOS WidgetKit / Android Glance via expo-widgets) */
export const widgetsAvailable = () => hasNativeModule('ExpoWidgets')
/** iOS Live Activity (expo-widgets, iOS 16.2+) */
export const liveActivityAvailable = () => Platform.OS === 'ios' && hasNativeModule('ExpoWidgets')
/** Android ongoing countdown notification (inline module native-modules/PrayerCountdownModule.kt) */
export const androidCountdownAvailable = () => Platform.OS === 'android' && hasNativeModule('PrayerCountdownModule')
/** either flavour of the live prayer countdown */
export const liveCountdownAvailable = () => liveActivityAvailable() || androidCountdownAvailable()
/** bundled notification sounds (expo-notifications "sounds" plugin) exist only in a native build */
export const customSoundsAvailable = () => isNativeOS && !isExpoGo
