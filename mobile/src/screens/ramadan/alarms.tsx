import { View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { Glyph, IconButton, Txt } from '@/components/ui'
import { Group, SwitchRow } from '../settings/parts'
import { useI18n } from '@/hooks/use-i18n'
import { ALARM_LEADS } from '@/features/notifications/ramadan-alarms'
import { askNotificationPermission } from '@/features/notifications/ask-permission'
import { useRamadanPrefs } from '@/features/notifications/ramadan-prefs'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

/** Optional suhoor / iftar alarms: "X minutes before". Scheduled only on Ramadan days (see ramadan-alarms.ts). */
export function RamadanAlarms({ index }: { index: number }) {
  const { t } = useI18n()
  return (
    <Group
      index={index}
      title={t({ en: 'Alarms', bn: 'অ্যালার্ম', ar: 'التنبيهات' })}
      footer={t({ en: 'Alarms ring only during Ramadan, for the next few days at a time, and use the times above.', bn: 'অ্যালার্ম শুধু রমজানে বাজে, পরের কয়েক দিনের জন্য, উপরের সময় অনুযায়ী।', ar: 'تعمل التنبيهات في رمضان فقط، للأيام القليلة القادمة، وفق الأوقات أعلاه.' })}>
      <AlarmRows kind="suhoor" />
      <AlarmRows kind="iftar" last />
    </Group>
  )
}

function AlarmRows({ kind, last }: { kind: 'suhoor' | 'iftar'; last?: boolean }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const cfg = useRamadanPrefs((s) => s[kind])
  const setAlarm = useRamadanPrefs((s) => s.setAlarm)
  const name = kind === 'suhoor' ? t({ en: 'Suhoor alarm', bn: 'সেহরির অ্যালার্ম', ar: 'تنبيه السحور' }) : t({ en: 'Iftar alarm', bn: 'ইফতারের অ্যালার্ম', ar: 'تنبيه الإفطار' })
  const moment = kind === 'suhoor' ? t({ en: 'suhoor ends', bn: 'সেহরির শেষ', ar: 'نهاية السحور' }) : t({ en: 'iftar', bn: 'ইফতার', ar: 'الإفطار' })
  const before = kind === 'suhoor' ? t({ en: 'Before suhoor ends', bn: 'সেহরির শেষ সময়ের আগে', ar: 'قبل نهاية السحور' }) : t({ en: 'Before iftar', bn: 'ইফতারের আগে', ar: 'قبل الإفطار' })
  const lead = (m: number) => (m === 0 ? t({ en: 'At the time', bn: 'ঠিক সময়ে', ar: 'في الوقت' }) : t({ en: `${m} min before`, bn: `${n(m)} মিনিট আগে`, ar: `قبل ${m} د` }))
  const idx = Math.max(0, ALARM_LEADS.findIndex((x) => x === cfg.before))
  const step = (d: 1 | -1) => setAlarm(kind, { before: ALARM_LEADS[Math.min(ALARM_LEADS.length - 1, Math.max(0, idx + d))] })
  const toggle = async (v: boolean) => {
    if (!v) return setAlarm(kind, { on: false })
    if (await askNotificationPermission(t, { en: 'the Ramadan alarms', bn: 'রমজানের অ্যালার্ম', ar: 'تنبيهات رمضان' })) setAlarm(kind, { on: true })
  }
  return (
    <>
      <SwitchRow icon="bell" label={name} sub={cfg.on ? `${lead(cfg.before)} · ${moment}` : before} value={cfg.on} onChange={(v) => void toggle(v)} last={last && !cfg.on} />
      {cfg.on ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 56, paddingVertical: space.sm }}>
            <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Glyph name="clock" size={16} color={c.primary} weight="semibold" />
            </View>
            <Txt variant="body" weight="semi" style={{ flex: 1 }}>
              {t({ en: 'Ring', bn: 'বাজবে', ar: 'التنبيه' })}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
              <IconButton icon="minus" size={34} label={t({ en: 'Fewer minutes before', bn: 'কম মিনিট আগে', ar: 'دقائق أقل' })} haptics="select" onPress={() => step(-1)} />
              <Txt variant="callout" weight="bold" accessibilityLiveRegion="polite" style={{ minWidth: 110, textAlign: 'center', color: c.primary }}>
                {lead(cfg.before)}
              </Txt>
              <IconButton icon="plus" size={34} label={t({ en: 'More minutes before', bn: 'বেশি মিনিট আগে', ar: 'دقائق أكثر' })} haptics="select" onPress={() => step(1)} />
            </View>
          </View>
        </Animated.View>
      ) : null}
    </>
  )
}
