import { View } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { TOTAL_AYAHS } from '@shared/lib/plans'
import { Button, Card, Icon, PressCard, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { calmIn } from '@/theme/motion'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { AnimatedBar } from '../_shared/glass-controls'
import { juzLabel, minutesLabel, rangeLabel } from './format'
import { markPortionRead, readNow, useActivePlan } from './use-plan'

/**
 * "Today's reading" — the active plan's portion with Read now / Mark read, or an invitation to start a plan.
 * Self-contained (reads the plans store itself), so it can be dropped into any screen:
 *   <TodayReadingCard />
 */
export function TodayReadingCard() {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const a = useActivePlan()

  if (!a || a.status.finished) {
    return (
      <PressCard variant="gold" onPress={() => router.push('/plan' as never)} accessibilityLabel={t({ en: 'Start a reading plan', bn: 'পাঠ পরিকল্পনা শুরু করুন', ar: 'ابدأ خطة قراءة' })} style={{ marginHorizontal: gutter }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name="khatam" size={44} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading" weight="bold">
              {a?.status.finished ? t({ en: 'Khatm complete, mā shāʾ Allāh!', bn: 'খতম সম্পূর্ণ, মাশাআল্লাহ!', ar: 'تمّت الختمة، ما شاء الله!' }) : t({ en: "Today's reading", bn: 'আজকের পাঠ', ar: 'ورد اليوم' })}
            </Txt>
            <Txt variant="caption" tone="muted">
              {a?.status.finished ? t({ en: 'Plan your next one.', bn: 'পরের খতমের পরিকল্পনা করুন।', ar: 'خطّط لختمتك القادمة.' }) : t({ en: 'Pick a 7, 15, 30 or 60-day plan and get a portion each day.', bn: '৭, ১৫, ৩০ বা ৬০ দিনের পরিকল্পনা বেছে নিন, প্রতিদিন একটি অংশ পাবেন।', ar: 'اختر خطة ٧ أو ١٥ أو ٣٠ أو ٦٠ يومًا وستجد وردًا لكل يوم.' })}
            </Txt>
          </View>
        </View>
      </PressCard>
    )
  }

  const { plan, status: st } = a
  const open = () => router.push('/plan' as never)
  return (
    <Animated.View entering={calmIn(0)}>
      <Card style={{ marginHorizontal: gutter }}>
        <PressableScale scaleTo={0.99} onPress={open} accessibilityLabel={t({ en: 'Open reading plan', bn: 'পাঠ পরিকল্পনা খুলুন', ar: 'افتح خطة القراءة' })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name="khatam" size={40} />
            <View style={{ flex: 1 }}>
              <Txt variant="micro" weight="bold" tone="primary" style={{ textTransform: 'uppercase' }}>
                {st.notStarted ? t({ en: 'Starts soon', bn: 'শীঘ্রই শুরু', ar: 'يبدأ قريبًا' }) : t({ en: "Today's reading", bn: 'আজকের পাঠ', ar: 'ورد اليوم' })}
                {' · '}
                {t({ en: `Day ${Math.min(st.dayIndex + 1, plan.days)}/${plan.days}`, bn: `দিন ${n(Math.min(st.dayIndex + 1, plan.days))}/${n(plan.days)}`, ar: `اليوم ${n(Math.min(st.dayIndex + 1, plan.days))}/${n(plan.days)}` })}
              </Txt>
              {st.portion ? (
                <>
                  <Txt variant="subheading" weight="bold">
                    {juzLabel(t, n, st.portion)}
                  </Txt>
                  <Txt variant="caption" tone="muted" numberOfLines={1}>
                    {rangeLabel(lang, n, st.portion)}
                  </Txt>
                </>
              ) : (
                <Txt variant="subheading" weight="bold" tone="primary">
                  {t({ en: 'Today is complete. Well done.', bn: 'আজকের অংশ সম্পন্ন। মাশাআল্লাহ।', ar: 'اكتمل ورد اليوم. أحسنت.' })}
                </Txt>
              )}
            </View>
            <Txt variant="title" script="display" weight="bold" color={c.primary} style={{ fontVariant: ['tabular-nums'] }}>
              {n(st.percent)}%
            </Txt>
          </View>
        </PressableScale>
        <AnimatedBar value={plan.doneOrd / TOTAL_AYAHS} height={6} color={c.primary} track={c.muted} style={{ marginTop: space.md }} />
        {st.behindDays > 0 ? (
          <Txt variant="caption" tone="gold" weight="semi" style={{ marginTop: space.sm }}>
            {t({ en: `${st.behindDays} day${st.behindDays === 1 ? '' : 's'} behind, today's portion is re-balanced`, bn: `${n(st.behindDays)} দিন পিছিয়ে, আজকের অংশ নতুন করে সাজানো`, ar: `متأخر ${n(st.behindDays)} يومًا، أُعيد توزيع ورد اليوم` })}
          </Txt>
        ) : null}
        {st.portion ? (
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
            <Button label={t({ en: 'Read now', bn: 'এখনই পড়ুন', ar: 'اقرأ الآن' })} size="sm" icon="book" onPress={() => readNow(a)} />
            <Button
              label={t({ en: 'Mark read', bn: 'পড়া হয়েছে', ar: 'تمت القراءة' })}
              size="sm"
              kind="secondary"
              icon="check"
              haptics={false}
              onPress={() => {
                if (markPortionRead(a)) haptic.success()
              }}
            />
            <View style={{ flex: 1 }} />
            <Txt variant="caption" tone="muted" style={{ alignSelf: 'center' }}>
              {minutesLabel(t, n, st.portion)}
            </Txt>
          </View>
        ) : null}
      </Card>
    </Animated.View>
  )
}

