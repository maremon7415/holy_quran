import { Alert, Platform, View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { Host, Switch } from '@expo/ui'
import { Card, Glyph, IconButton, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { formatTime, stepTime } from '@/features/notifications/daily-ayah'
import { openSystemSettings, requestPermission } from '@/features/notifications/scheduler'
import { usePlanReminderPrefs } from '@/features/notifications/plan-reminder-prefs'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'

/** the daily plan reminder: switch + time. The scheduler re-plans on every change of these prefs. */
export function PlanReminder() {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const { enabled, hour, minute } = usePlanReminderPrefs()
  const set = usePlanReminderPrefs((s) => s.set)
  const label = formatTime(hour, minute, lang)

  const toggle = async (v: boolean) => {
    if (!v) return set({ enabled: false })
    if (Platform.OS === 'web') return set({ enabled: true })
    const perm = await requestPermission()
    if (perm === 'granted') {
      set({ enabled: true })
      haptic.success()
      return
    }
    Alert.alert(
      t({ en: 'Notifications are off', bn: 'নোটিফিকেশন বন্ধ আছে', ar: 'الإشعارات متوقفة' }),
      t({ en: 'Allow notifications for Noor Quran in Settings to get your daily reading reminder.', bn: 'দৈনিক পাঠের রিমাইন্ডার পেতে সেটিংসে নূর কুরআনের নোটিফিকেশন চালু করুন।', ar: 'اسمح بإشعارات نور القرآن من الإعدادات لتصلك تذكيرات ورد القراءة.' }),
      [
        { text: t({ en: 'Not now', bn: 'এখন নয়', ar: 'ليس الآن' }), style: 'cancel' },
        { text: t({ en: 'Open Settings', bn: 'সেটিংস খুলুন', ar: 'فتح الإعدادات' }), onPress: openSystemSettings },
      ],
    )
  }

  return (
    <Card style={{ marginHorizontal: gutter, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Glyph name="bell" size={18} color={c.primary} weight="semibold" />
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="callout" weight="bold">
            {t({ en: 'Daily reminder', bn: 'দৈনিক রিমাইন্ডার', ar: 'تذكير يومي' })}
          </Txt>
          <Txt variant="caption" tone="muted">
            {enabled ? t({ en: `Every day at ${label}, skipped once today is read`, bn: `প্রতিদিন ${label}-এ, আজ পড়া হলে আসবে না`, ar: `كل يوم الساعة ${label}، ويُتخطى إن قرأت ورد اليوم` }) : t({ en: "A nudge with today's portion", bn: 'আজকের অংশসহ একটি মনে করিয়ে দেওয়া', ar: 'تنبيه بورد اليوم' })}
          </Txt>
        </View>
        <Host matchContents colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary}>
          <Switch value={enabled} onValueChange={(v) => void toggle(v)} />
        </Host>
      </View>
      {enabled ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
          <Txt variant="body" weight="semi">
            {t({ en: 'Time', bn: 'সময়', ar: 'الوقت' })}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <IconButton icon="minus" size={34} label={t({ en: '15 minutes earlier', bn: '১৫ মিনিট আগে', ar: 'أبكر بـ١٥ دقيقة' })} haptics="select" onPress={() => set(stepTime(hour, minute, -15))} onLongPress={() => set(stepTime(hour, minute, -60))} />
            <Txt variant="callout" weight="bold" accessibilityLiveRegion="polite" style={{ minWidth: 84, textAlign: 'center', fontVariant: ['tabular-nums'], color: c.primary }}>
              {label}
            </Txt>
            <IconButton icon="plus" size={34} label={t({ en: '15 minutes later', bn: '১৫ মিনিট পরে', ar: 'أبعد بـ١٥ دقيقة' })} haptics="select" onPress={() => set(stepTime(hour, minute, 15))} onLongPress={() => set(stepTime(hour, minute, 60))} />
          </View>
        </Animated.View>
      ) : null}
    </Card>
  )
}
