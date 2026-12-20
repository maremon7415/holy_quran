import { Alert, Platform } from 'react-native'
import type { Tr } from '@shared/lib/i18n/t'
import { haptic } from '@/lib/haptics'
import { openSystemSettings, requestPermission } from './scheduler'

/**
 * Turning a reminder on: asks the OS for notification permission and, when it was refused, explains how to allow it.
 * Resolves true when the reminder may be switched on (always on web, where reminders are a no-op).
 */
export async function askNotificationPermission(t: <T = string>(v: Tr<T>) => T, what: Tr): Promise<boolean> {
  if (Platform.OS === 'web') return true
  const perm = await requestPermission()
  if (perm === 'granted') {
    haptic.success()
    return true
  }
  Alert.alert(
    t({ en: 'Notifications are off', bn: 'নোটিফিকেশন বন্ধ আছে', ar: 'الإشعارات متوقفة' }),
    t({ en: `Allow notifications for Noor Quran in Settings to get ${t(what)}.`, bn: `${t(what)} পেতে সেটিংসে নূর কুরআনের নোটিফিকেশন চালু করুন।`, ar: `اسمح بإشعارات نور القرآن من الإعدادات لتصلك ${t(what)}.` }),
    [
      { text: t({ en: 'Not now', bn: 'এখন নয়', ar: 'ليس الآن' }), style: 'cancel' },
      { text: t({ en: 'Open Settings', bn: 'সেটিংস খুলুন', ar: 'فتح الإعدادات' }), onPress: openSystemSettings },
    ],
  )
  return false
}
