import { memo } from 'react'
import { View } from 'react-native'
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated'
import { Glyph, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, stagger } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNarrow } from '@/hooks/use-narrow'
import { fmtClock, DAILY } from '@/features/prayer/use-prayer'
import { REMINDER_NAMES, type DayTimes, type ReminderKey, type PrayerKey } from '@shared/lib/prayer/times'
import type { ReminderCfg } from '@shared/lib/stores/prayer'
import { Badge, BellButton } from './bits'

const SUBTITLE: Partial<Record<ReminderKey, { en: string; bn: string; ar: string }>> = {
  fajr: { en: 'Dawn', bn: 'ভোর', ar: 'الفجر الصادق' },
  sunrise: { en: 'Sun rises', bn: 'সূর্য ওঠে', ar: 'شروق الشمس' },
  dhuhr: { en: 'Midday', bn: 'দুপুর', ar: 'الظهيرة' },
  jumuah: { en: 'Friday congregation', bn: 'শুক্রবারের জামাত', ar: 'صلاة الجمعة' },
  asr: { en: 'Afternoon', bn: 'বিকাল', ar: 'العصر' },
  maghrib: { en: 'Sunset', bn: 'সূর্যাস্ত', ar: 'الغروب' },
  isha: { en: 'Night', bn: 'রাত', ar: 'الليل' },
  tahajjud: { en: 'Last third of the night', bn: 'রাতের শেষ তৃতীয়াংশ', ar: 'الثلث الأخير من الليل' },
}

interface RowProps {
  k: ReminderKey
  at: number
  tz: string | null
  state: 'past' | 'current' | 'next' | 'future'
  cfg: ReminderCfg
  onToggle: (k: ReminderKey) => void
  index: number
}

const Row = memo(function Row({ k, at, tz, state, cfg, onToggle, index }: RowProps) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const current = state === 'current'
  const narrow = useNarrow()
  const name = t(REMINDER_NAMES[k])
  const time = fmtClock(at, tz, lang)
  const clock = (
    <Txt variant="subheading" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>
      {time}
    </Txt>
  )
  return (
    <Animated.View
      entering={FadeInDown.springify().damping(22).delay(stagger(index))}
      layout={LinearTransition.springify().damping(24)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingLeft: space.lg, paddingRight: space.sm, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: current ? c.accent : 'transparent', borderWidth: 1, borderColor: current ? c.primary : 'transparent', opacity: state === 'past' ? 0.6 : 1 }}>
      {/* the bell stays outside: inside one accessible element a screen reader could not reach it */}
      <View accessible accessibilityLabel={`${name}, ${time}${current ? `, ${t({ en: 'now', bn: 'এখন', ar: 'الآن' })}` : ''}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 10, alignItems: 'center' }}>
          {state === 'past' ? <Glyph name="check" size={11} color={c.mutedForeground} weight="bold" /> : <View style={{ width: current ? 10 : 7, height: current ? 10 : 7, borderRadius: 5, backgroundColor: current ? c.primary : state === 'next' ? c.gold : c.border }} />}
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm }}>
            <Txt variant="subheading" weight={current ? 'bold' : 'semi'}>
              {name}
            </Txt>
            {current ? <Badge label={t({ en: 'Now', bn: 'এখন', ar: 'الآن' })} /> : state === 'next' ? <Badge tone="gold" label={t({ en: 'Next', bn: 'পরবর্তী', ar: 'التالي' })} /> : null}
          </View>
          {/* little room: the time takes the place of the description */}
          {narrow ? (
            clock
          ) : (
            <Txt variant="caption" tone="muted" numberOfLines={1}>
              {t(SUBTITLE[k] ?? { en: '' })}
            </Txt>
          )}
        </View>
        {narrow ? null : clock}
      </View>
      <BellButton on={cfg.on} onToggle={() => onToggle(k)} label={t({ en: `${REMINDER_NAMES[k].en} reminder`, bn: `${REMINDER_NAMES[k].bn} রিমাইন্ডার`, ar: `تذكير ${REMINDER_NAMES[k].ar}` })} />
    </Animated.View>
  )
})

export function TodayList({ day, tz, now, reminders, onToggle }: { day: DayTimes; tz: string | null; now: number; reminders: Record<ReminderKey, ReminderCfg>; onToggle: (k: ReminderKey) => void }) {
  const { c, shadow } = useTheme()
  const keys: PrayerKey[] = DAILY
  const idxNext = keys.findIndex((k) => day.times[k] > now)
  const started = idxNext === -1 ? keys.length : idxNext
  // current = last prayer that has started; sunrise is a marker, not a prayer, so Fajr stays current through it
  let curIdx = started - 1
  if (curIdx >= 0 && keys[curIdx] === 'sunrise') curIdx -= 1
  const rows: { k: ReminderKey; at: number; state: RowProps['state'] }[] = keys.map((k, i) => {
    const rk: ReminderKey = k === 'dhuhr' && day.friday ? 'jumuah' : k
    const state = i === idxNext ? 'next' : i === curIdx ? 'current' : i < started ? 'past' : 'future'
    return { k: rk, at: day.times[k], state }
  })
  // the "current" prayer is the last one that has started; sunrise has no window of its own so Fajr stays current until it
  rows.push({ k: 'tahajjud', at: day.times.tahajjud, state: day.times.tahajjud < now ? 'past' : 'future' })
  return (
    <View style={[{ marginHorizontal: gutter, padding: space.sm, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: 2 }, shadow(1)]}>
      {rows.map((r, i) => (
        <Row key={r.k} index={i} k={r.k} at={r.at} tz={tz} state={r.state} cfg={reminders[r.k]} onToggle={onToggle} />
      ))}
    </View>
  )
}
