import { View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { Glyph, IconButton, Txt } from '@/components/ui'
import { Group, SwitchRow } from '../settings/parts'
import { useI18n } from '@/hooks/use-i18n'
import { askNotificationPermission } from '@/features/notifications/ask-permission'
import { useAdhkarPrefs } from '@/features/notifications/adhkar-prefs'
import { formatTime, stepTime } from '@/features/notifications/daily-ayah'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

/** Optional morning / evening reminders at times the user sets (a notification that opens this screen). */
export function AdhkarReminders() {
  const { t } = useI18n()
  return (
    <Group
      index={2}
      title={t({ en: 'Reminders', bn: 'রিমাইন্ডার', ar: 'التذكيرات' })}
      footer={t({ en: 'A gentle notification each day at the time you choose. Stays on your device.', bn: 'আপনার পছন্দের সময়ে প্রতিদিন একটি মৃদু নোটিফিকেশন। সবকিছু আপনার ফোনেই থাকে।', ar: 'إشعار لطيف كل يوم في الوقت الذي تختاره. يبقى على جهازك.' })}>
      <SlotRows which="morning" />
      <SlotRows which="evening" last />
    </Group>
  )
}

function SlotRows({ which, last }: { which: 'morning' | 'evening'; last?: boolean }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const slot = useAdhkarPrefs((s) => s[which])
  const setSlot = useAdhkarPrefs((s) => s.setSlot)
  const name = which === 'morning' ? t({ en: 'Morning adhkar', bn: 'সকালের যিকির', ar: 'أذكار الصباح' }) : t({ en: 'Evening adhkar', bn: 'সন্ধ্যার যিকির', ar: 'أذكار المساء' })
  const label = formatTime(slot.hour, slot.minute, lang)
  const toggle = async (v: boolean) => {
    if (!v) return setSlot(which, { on: false })
    if (await askNotificationPermission(t, { en: 'the adhkar reminders', bn: 'যিকিরের রিমাইন্ডার', ar: 'تذكيرات الأذكار' })) setSlot(which, { on: true })
  }
  const step = (d: number) => setSlot(which, stepTime(slot.hour, slot.minute, d)) // the notification sync re-plans on every prefs change
  return (
    <>
      <SwitchRow icon={which === 'morning' ? 'sun' : 'moon'} label={name} sub={slot.on ? t({ en: `Every day at ${label}`, bn: `প্রতিদিন ${label}-এ`, ar: `كل يوم الساعة ${label}` }) : t({ en: 'Off', bn: 'বন্ধ', ar: 'متوقف' })} value={slot.on} onChange={(v) => void toggle(v)} last={last && !slot.on} />
      {slot.on ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 56, paddingVertical: space.sm }}>
            <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Glyph name="clock" size={16} color={c.primary} weight="semibold" />
            </View>
            <Txt variant="body" weight="semi" style={{ flex: 1 }}>
              {t({ en: 'Time', bn: 'সময়', ar: 'الوقت' })}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
              <IconButton icon="minus" size={34} label={t({ en: '15 minutes earlier', bn: '১৫ মিনিট আগে', ar: 'أبكر بـ١٥ دقيقة' })} haptics="select" onPress={() => step(-15)} onLongPress={() => step(-60)} />
              <Txt variant="callout" weight="bold" accessibilityLiveRegion="polite" style={{ minWidth: 84, textAlign: 'center', fontVariant: ['tabular-nums'], color: c.primary }}>
                {label}
              </Txt>
              <IconButton icon="plus" size={34} label={t({ en: '15 minutes later', bn: '১৫ মিনিট পরে', ar: 'أبعد بـ١٥ دقيقة' })} haptics="select" onPress={() => step(15)} onLongPress={() => step(60)} />
            </View>
          </View>
        </Animated.View>
      ) : null}
    </>
  )
}
