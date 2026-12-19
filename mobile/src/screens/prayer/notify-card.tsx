import { View } from 'react-native'
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated'
import { useState } from 'react'
import { Button, Icon, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { openSystemSettings } from '@/features/notifications/scheduler'
import { useReminders } from '@/features/prayer/use-reminders'

/**
 * Permission explainer: says what will happen before the OS prompt (iOS only lets us ask once).
 * Hidden once granted, on web, and when the user has no use for it.
 */
export function NotifyCard() {
  const { c } = useTheme()
  const { t } = useI18n()
  const { anyOn, enableFive, perm } = useReminders()
  const [busy, setBusy] = useState(false)
  if (perm.state === 'loading' || perm.state === 'unsupported' || perm.state === 'granted') return null
  const denied = perm.state === 'denied'
  if (denied && !anyOn) return null
  return (
    <Animated.View entering={FadeInDown.springify().damping(22)} exiting={FadeOut.duration(160)} layout={LinearTransition.springify().damping(24)} style={{ marginHorizontal: gutter, marginTop: space.lg, padding: space.lg, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: denied ? c.gold : c.border, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <Icon name="lantern" size={48} />
        <View style={{ flex: 1 }}>
          <Txt variant="subheading" weight="bold" accessibilityRole="header">
            {denied ? t({ en: 'Notifications are off', bn: 'নোটিফিকেশন বন্ধ', ar: 'الإشعارات متوقفة' }) : t({ en: 'Never miss a prayer', bn: 'কোনো নামাজ মিস নয়', ar: 'لا تفوّتك صلاة' })}
          </Txt>
          <Txt variant="callout" tone="muted" style={{ marginTop: 2 }}>
            {denied
              ? t({ en: 'Your reminders can’t ring until you allow notifications in system settings.', bn: 'সিস্টেম সেটিংসে নোটিফিকেশন চালু না করলে রিমাইন্ডার বাজবে না।', ar: 'لن تعمل التذكيرات حتى تسمح بالإشعارات من إعدادات النظام.' })
              : t({ en: 'A gentle reminder at each prayer time, even when the app is closed. Stays on your device — no account needed.', bn: 'অ্যাপ বন্ধ থাকলেও প্রতি নামাজের সময় মৃদু রিমাইন্ডার। সবকিছু আপনার ফোনেই থাকে — অ্যাকাউন্ট লাগে না।', ar: 'تذكير لطيف عند كل صلاة حتى لو كان التطبيق مغلقًا. يبقى على جهازك — دون حساب.' })}
          </Txt>
        </View>
      </View>
      {denied ? (
        <Button label={t({ en: 'Open settings', bn: 'সেটিংস খুলুন', ar: 'فتح الإعدادات' })} icon="settings" kind="gold" onPress={() => void openSystemSettings()} />
      ) : (
        <Button
          label={t({ en: 'Turn on prayer reminders', bn: 'নামাজের রিমাইন্ডার চালু করুন', ar: 'تفعيل تذكيرات الصلاة' })}
          icon="bell.fill"
          loading={busy}
          onPress={async () => {
            setBusy(true)
            await enableFive().catch(() => {})
            setBusy(false)
          }}
        />
      )}
    </Animated.View>
  )
}
