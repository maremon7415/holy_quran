import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated'
import { Host, Picker, Switch } from '@expo/ui'
import { useAppStore } from '@shared/lib/store'
import { BEFORE_OPTIONS, type ReminderSound } from '@shared/lib/stores/prayer'
import { REMINDER_KEYS, REMINDER_NAMES, type ReminderKey } from '@shared/lib/prayer/times'
import { METHOD_NAMES, type MethodId } from '@shared/lib/places/cities'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { MOON } from '@shared/lib/places/moon-text'
import { MoonSettingControl } from '../_shared/moon-setting'
import { Segmented } from '../_shared/segmented'
import { Button, Chip, Glyph, PressCard, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, stagger } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useCityName } from '@/hooks/use-city-name'
import { haptic } from '@/lib/haptics'
import { router } from 'expo-router'
import { useReminders } from '@/features/prayer/use-reminders'
import { openSystemSettings, sendTestNotification } from '@/features/notifications/scheduler'
import { Badge } from './bits'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

function Section({ title, footer, children, index = 0 }: { title: string; footer?: string; children: ReactNode; index?: number }) {
  const { c, shadow } = useTheme()
  return (
    <Animated.View entering={FadeInDown.springify().damping(22).delay(stagger(index, 50))} style={{ marginTop: space.xl }}>
      <Txt variant="micro" weight="bold" tone="muted" accessibilityRole="header" style={{ marginHorizontal: gutter + space.sm, marginBottom: space.sm, textTransform: 'uppercase' }}>
        {title}
      </Txt>
      <View style={[{ marginHorizontal: gutter, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }, shadow(1)]}>{children}</View>
      {footer ? (
        <Txt variant="caption" tone="muted" style={{ marginHorizontal: gutter + space.sm, marginTop: space.sm }}>
          {footer}
        </Txt>
      ) : null}
    </Animated.View>
  )
}

const Divider = () => {
  const { c } = useTheme()
  return <View style={{ height: 1, backgroundColor: c.border, marginLeft: space.lg }} />
}

function ReminderBlock({ k }: { k: ReminderKey }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const cfg = usePrayerPrefs((s) => s.reminders[k])
  const set = usePrayerPrefs((s) => s.setReminder)
  const { toggle } = useReminders()
  const name = REMINDER_NAMES[k]
  const sub =
    k === 'tahajjud' ? t({ en: 'Last third of the night', bn: 'রাতের শেষ তৃতীয়াংশ', ar: 'الثلث الأخير من الليل' }) : k === 'jumuah' ? t({ en: 'Replaces Dhuhr on Fridays', bn: 'শুক্রবার যোহরের বদলে', ar: 'بدل الظهر يوم الجمعة' }) : null
  return (
    <Animated.View layout={LinearTransition.springify().damping(24)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.sm, minHeight: 56 }}>
        <View style={{ flex: 1 }}>
          <Txt variant="subheading" weight="semi">
            {t(name)}
          </Txt>
          {sub ? (
            <Txt variant="caption" tone="muted">
              {sub}
            </Txt>
          ) : null}
        </View>
        <Host matchContents colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary}>
          <Switch value={cfg.on} onValueChange={() => { haptic.select(); toggle(k) }} />
        </Host>
      </View>
      {cfg.on ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)} style={{ paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.md }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {BEFORE_OPTIONS.map((m) => (
              <Chip key={m} selected={cfg.before === m} onPress={() => set(k, { before: m })} label={m === 0 ? t({ en: 'On time', bn: 'ঠিক সময়ে', ar: 'في الوقت' }) : t({ en: `${m} min before`, bn: `${n(m)} মিনিট আগে`, ar: `قبل ${m} د` })} />
            ))}
          </View>
          <Segmented<ReminderSound>
            value={cfg.sound}
            onChange={(s) => set(k, { sound: s })}
            options={[
              { value: 'azan', label: t({ en: 'Azan', bn: 'আযান', ar: 'أذان' }) },
              { value: 'chime', label: t({ en: 'Chime', bn: 'চাইম', ar: 'نغمة' }) },
              { value: 'silent', label: t({ en: 'Silent', bn: 'নীরব', ar: 'صامت' }) },
            ]}
          />
        </Animated.View>
      ) : null}
      <View style={{ height: 1, backgroundColor: c.border, marginLeft: space.lg }} />
    </Animated.View>
  )
}

export function PrayerSettingsScreen() {
  const tabInset = useTabBarInset(80)
  const { c } = useTheme()
  const { t, n } = useI18n()
  const method = useAppStore((s) => s.prayerMethod)
  const setMethod = useAppStore((s) => s.setPrayerMethod)
  const city = useCityName()
  const madhab = usePrayerPrefs((s) => s.madhab)
  const setMadhab = usePrayerPrefs((s) => s.setMadhab)
  const { reminders, enableFive, disableAll, perm, anyOn } = useReminders()
  const [testing, setTesting] = useState(false)
  const count = REMINDER_KEYS.filter((k) => reminders[k].on).length
  const methodIds = Object.keys(METHOD_NAMES) as MethodId[]

  const test = async () => {
    setTesting(true)
    if (perm.state !== 'granted' && (await perm.request()) !== 'granted') return setTesting(false)
    const first = REMINDER_KEYS.find((k) => reminders[k].on)
    await sendTestNotification(t({ en: 'Test reminder', bn: 'পরীক্ষামূলক রিমাইন্ডার', ar: 'تذكير تجريبي' }), t({ en: 'Noor Quran will remind you like this.', bn: 'নূর কুরআন এভাবেই আপনাকে মনে করিয়ে দেবে।', ar: 'سيذكّرك نور القرآن بهذا الشكل.' }), first ? reminders[first].sound : 'chime').catch(() => {})
    haptic.success()
    setTesting(false)
  }

  return (
    <Animated.ScrollView style={{ flex: 1, backgroundColor: c.background }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: tabInset }} showsVerticalScrollIndicator={false}>
      <Section title={t({ en: 'Location', bn: 'লোকেশন', ar: 'الموقع' })}>
        <PressCard variant="outline" onPress={() => router.push('/prayer/city')} haptics="select" accessibilityLabel={t({ en: 'Change location', bn: 'লোকেশন পরিবর্তন', ar: 'تغيير الموقع' })} style={{ borderWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: 0 }}>
          <Glyph name="mappin" size={20} color={c.primary} />
          <Txt variant="subheading" weight="semi" style={{ flex: 1 }}>
            {city ?? t({ en: 'Not set', bn: 'সেট করা নেই', ar: 'غير محدد' })}
          </Txt>
          <Glyph name="chevron.right" size={14} color={c.mutedForeground} />
        </PressCard>
      </Section>

      <Section
        index={1}
        title={t({ en: 'Calculation', bn: 'হিসাব পদ্ধতি', ar: 'طريقة الحساب' })}
        footer={t({ en: 'Pick the method your local mosque follows. Hanafi pushes Asr later (shadow = 2× object).', bn: 'আপনার এলাকার মসজিদ যে পদ্ধতি অনুসরণ করে সেটি বেছে নিন। হানাফি মাযহাবে আসর দেরিতে হয় (ছায়া = ২× বস্তু)।', ar: 'اختر الطريقة التي يتبعها مسجدك. المذهب الحنفي يؤخر العصر (الظل = مثلان).' })}>
        <View style={{ padding: space.lg, gap: space.md }}>
          <Txt variant="callout" weight="semi">
            {t({ en: 'Method', bn: 'পদ্ধতি', ar: 'الطريقة' })}
          </Txt>
          <Host matchContents={{ vertical: true }} colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary}>
            <Picker selectedValue={method} onValueChange={(v) => { haptic.select(); setMethod(String(v)) }} appearance="menu" accessibilityLabel={t({ en: 'Calculation method', bn: 'হিসাব পদ্ধতি', ar: 'طريقة الحساب' })}>
              {methodIds.map((id) => (
                <Picker.Item key={id} value={id} label={t(METHOD_NAMES[id])} />
              ))}
            </Picker>
          </Host>
          <Txt variant="callout" weight="semi" style={{ marginTop: space.sm }}>
            {t({ en: 'Asr calculation', bn: 'আসরের হিসাব', ar: 'حساب العصر' })}
          </Txt>
          <Segmented
            value={madhab}
            onChange={setMadhab}
            options={[
              { value: 'shafi' as const, label: t({ en: 'Standard', bn: 'শাফেয়ী/স্ট্যান্ডার্ড', ar: 'الجمهور' }) },
              { value: 'hanafi' as const, label: t({ en: 'Hanafi', bn: 'হানাফি', ar: 'حنفي' }) },
            ]}
          />
        </View>
      </Section>

      <Section index={2} title={t(MOON.title)}>
        <View style={{ padding: space.lg }}>
          <MoonSettingControl title={false} />
        </View>
      </Section>

      <Section
        index={3}
        title={t({ en: 'Reminders', bn: 'রিমাইন্ডার', ar: 'التذكيرات' })}
        footer={t({ en: 'Reminders are scheduled on your device for the next 7 days and refresh automatically. Azan and Chime use the device’s notification sound for now.', bn: 'রিমাইন্ডার আপনার ফোনেই পরের ৭ দিনের জন্য সেট হয় এবং নিজে থেকেই নবায়ন হয়। আযান ও চাইম আপাতত ডিভাইসের নোটিফিকেশন শব্দে বাজে।', ar: 'تُجدول التذكيرات على جهازك للأيام السبعة القادمة وتتجدد تلقائيًا. الأذان والنغمة يستخدمان صوت إشعار الجهاز حاليًا.' })}>
        <View style={{ padding: space.lg, gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Glyph name={perm.state === 'granted' ? 'checkCircle' : 'bell.slash'} size={18} color={perm.state === 'granted' ? c.primary : c.gold} />
            <Txt variant="callout" weight="semi" style={{ flex: 1 }}>
              {perm.state === 'granted'
                ? t({ en: 'Notifications allowed', bn: 'নোটিফিকেশন চালু আছে', ar: 'الإشعارات مسموح بها' })
                : perm.state === 'denied'
                  ? t({ en: 'Notifications blocked', bn: 'নোটিফিকেশন ব্লক', ar: 'الإشعارات محظورة' })
                  : perm.state === 'unsupported'
                    ? t({ en: 'Reminders need the mobile app', bn: 'রিমাইন্ডারের জন্য মোবাইল অ্যাপ লাগবে', ar: 'التذكيرات تتطلب تطبيق الجوال' })
                    : t({ en: 'Notifications not enabled yet', bn: 'নোটিফিকেশন এখনো চালু হয়নি', ar: 'لم يتم تفعيل الإشعارات بعد' })}
            </Txt>
            {count ? <Badge tone="gold" label={n(count)} /> : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {perm.state === 'denied' ? (
              <Button size="sm" icon="settings" label={t({ en: 'Open settings', bn: 'সেটিংস খুলুন', ar: 'فتح الإعدادات' })} onPress={() => void openSystemSettings()} />
            ) : (
              <Button size="sm" icon="bell.fill" label={t({ en: 'Five daily prayers', bn: 'পাঁচ ওয়াক্ত', ar: 'الصلوات الخمس' })} kind={anyOn ? 'secondary' : 'primary'} onPress={() => void enableFive()} />
            )}
            {anyOn ? <Button size="sm" kind="secondary" label={t({ en: 'Turn all off', bn: 'সব বন্ধ', ar: 'إيقاف الكل' })} onPress={disableAll} /> : null}
            {anyOn && perm.state !== 'unsupported' ? <Button size="sm" kind="ghost" icon="sparkles" loading={testing} label={t({ en: 'Send test', bn: 'টেস্ট পাঠান', ar: 'إرسال تجربة' })} onPress={() => void test()} /> : null}
          </View>
        </View>
        <Divider />
        {REMINDER_KEYS.map((k) => (
          <ReminderBlock key={k} k={k} />
        ))}
      </Section>
    </Animated.ScrollView>
  )
}
