import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'
import { useAppSettings } from '@/stores/app-settings'

const on = () => Platform.OS !== 'web' && useAppSettings.getState().haptics

/** Haptic vocabulary — one meaning per call so the app feels consistent. */
export const haptic = {
  /** selection change: tabs, chips, toggles, scrubbing */
  select: () => on() && void Haptics.selectionAsync().catch(() => {}),
  /** a press that does something */
  tap: () => on() && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  /** a heavier commit: tasbih count, bookmark, drag snap */
  firm: () => on() && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  /** goal reached, saved, synced */
  success: () => on() && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warn: () => on() && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
}
