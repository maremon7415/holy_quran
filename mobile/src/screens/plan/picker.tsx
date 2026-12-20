import { useMemo, useState } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { PRESETS, TOTAL_AYAHS, addDays, daysForPreset, dayDiff, schedule, type PlanPreset } from '@shared/lib/plans'
import { usePlans } from '@shared/lib/stores/plans'
import { Button, Card, IconButton, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { calmIn } from '@/theme/motion'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { dateLabel, juzLabel, minutesLabel } from './format'
import { useToday } from './use-plan'

/** Plan picker: 7 / 15 / 30 / 60 days, a year, or your own finish date. */
export function PlanPicker({ onStarted }: { onStarted?: () => void }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const today = useToday()
  const create = usePlans((s) => s.create)
  const [preset, setPreset] = useState<PlanPreset>('d30')
  const [end, setEnd] = useState(() => addDays(today, 44))

  const days = daysForPreset(preset, { endDate: end, today })
  const sched = useMemo(() => schedule(days), [days])
  const avg = Math.round(TOTAL_AYAHS / days)

  const label = (p: PlanPreset): { title: string; sub?: string } =>
    ({
      d7: { title: t({ en: '7 days', bn: '৭ দিন', ar: '٧ أيام' }) },
      d15: { title: t({ en: '15 days', bn: '১৫ দিন', ar: '١٥ يومًا' }) },
      d30: { title: t({ en: '30 days', bn: '৩০ দিন', ar: '٣٠ يومًا' }), sub: t({ en: 'Ramadan · a juz a day', bn: 'রমজান · দিনে এক পারা', ar: 'رمضان · جزء يوميًا' }) },
      d60: { title: t({ en: '60 days', bn: '৬০ দিন', ar: '٦٠ يومًا' }), sub: t({ en: 'half a juz a day', bn: 'দিনে অর্ধ পারা', ar: 'نصف جزء يوميًا' }) },
      d365: { title: t({ en: '1 year', bn: '১ বছর', ar: 'سنة' }), sub: t({ en: 'about a page and a half', bn: 'দিনে প্রায় দেড় পৃষ্ঠা', ar: 'نحو صفحة ونصف يوميًا' }) },
      custom: { title: t({ en: 'By a date', bn: 'নির্দিষ্ট তারিখে', ar: 'بحلول تاريخ' }), sub: t({ en: 'you pick the finish', bn: 'শেষ তারিখ আপনার', ar: 'تحدد موعد الإنهاء' }) },
    })[p]

  const stepEnd = (d: number) => {
    const next = addDays(end, d)
    if (dayDiff(today, next) < 0) return
    haptic.select()
    setEnd(next)
  }

  return (
    <Card style={{ marginHorizontal: gutter, gap: space.md }}>
      <Txt variant="subheading" weight="bold">
        {t({ en: 'Choose your pace', bn: 'আপনার গতি বেছে নিন', ar: 'اختر وتيرتك' })}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }} accessibilityRole="radiogroup">
        {PRESETS.map((p) => {
          const l = label(p)
          const on = preset === p
          return (
            <PressableScale
              key={p}
              haptics="select"
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={l.sub ? `${l.title}, ${l.sub}` : l.title}
              onPress={() => setPreset(p)}
              style={{ width: '48%', flexGrow: 1, padding: space.md, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 1.5, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.accent : c.secondary }}>
              <Txt variant="callout" weight="bold" color={on ? c.primary : c.foreground}>
                {l.title}
              </Txt>
              {l.sub ? (
                <Txt variant="micro" tone="muted">
                  {l.sub}
                </Txt>
              ) : null}
            </PressableScale>
          )
        })}
      </View>

      {preset === 'custom' ? (
        <Animated.View entering={calmIn(0)} style={{ gap: space.sm }}>
          <Txt variant="caption" tone="muted" weight="semi">
            {t({ en: 'Finish by', bn: 'শেষ করার তারিখ', ar: 'الإنهاء بحلول' })}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <IconButton icon="chevron.left" size={34} label={t({ en: 'A week earlier', bn: 'এক সপ্তাহ আগে', ar: 'أسبوع أبكر' })} onPress={() => stepEnd(-7)} onLongPress={() => stepEnd(-30)} />
            <IconButton icon="minus" size={34} label={t({ en: 'A day earlier', bn: 'একদিন আগে', ar: 'يوم أبكر' })} onPress={() => stepEnd(-1)} />
            <Txt variant="callout" weight="bold" color={c.primary} accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center' }}>
              {dateLabel(end, lang, true)}
            </Txt>
            <IconButton icon="plus" size={34} label={t({ en: 'A day later', bn: 'একদিন পরে', ar: 'يوم أبعد' })} onPress={() => stepEnd(1)} />
            <IconButton icon="chevron.right" size={34} label={t({ en: 'A week later', bn: 'এক সপ্তাহ পরে', ar: 'أسبوع أبعد' })} onPress={() => stepEnd(7)} onLongPress={() => stepEnd(30)} />
          </View>
        </Animated.View>
      ) : null}

      <View style={{ backgroundColor: c.secondary, borderRadius: radius.lg, padding: space.md, borderCurve: 'continuous' }}>
        <Txt variant="callout" weight="semi">
          {t({ en: `${days} day${days === 1 ? '' : 's'} · about ${avg} ayahs a day`, bn: `${n(days)} দিন · দৈনিক প্রায় ${n(avg)}টি আয়াত`, ar: `${n(days)} يومًا · نحو ${n(avg)} آية يوميًا` })}
        </Txt>
        <Txt variant="caption" tone="muted">
          {t({ en: `Day 1: ${juzLabel(t, n, sched[0])}, ${minutesLabel(t, n, sched[0])}`, bn: `১ম দিন: ${juzLabel(t, n, sched[0])}, ${minutesLabel(t, n, sched[0])}`, ar: `اليوم الأول: ${juzLabel(t, n, sched[0])}، ${minutesLabel(t, n, sched[0])}` })}
        </Txt>
      </View>

      <Button
        label={t({ en: 'Start this plan', bn: 'এই পরিকল্পনা শুরু করুন', ar: 'ابدأ هذه الخطة' })}
        size="lg"
        onPress={() => {
          create({ preset, endDate: preset === 'custom' ? end : undefined })
          haptic.success()
          onStarted?.()
        }}
      />
    </Card>
  )
}
