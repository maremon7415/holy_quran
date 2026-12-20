import { useState } from 'react'
import { Alert, Platform, View } from 'react-native'
import { Stack } from 'expo-router'
import Animated from 'react-native-reanimated'
import { TOTAL_AYAHS } from '@shared/lib/plans'
import { usePlans } from '@shared/lib/stores/plans'
import { Button, Card, Icon, LoadingView, SectionHeader, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { AnimatedBar } from '../_shared/glass-controls'
import { FeatureHero, enter } from '../more/kit'
import { useMounted } from '../journey/use-mounted'
import { PlanCalendar } from './calendar'
import { juzLabel, minutesLabel, rangeLabel } from './format'
import { PlanPicker } from './picker'
import { PlanReminder } from './reminder'
import { markPortionRead, readFrom, readNow, useActivePlan, type ActivePlan } from './use-plan'

function Today({ a }: { a: ActivePlan }) {
  const { t, n, lang } = useI18n()
  const extend = usePlans((s) => s.extend)
  const archive = usePlans((s) => s.archive)
  const { plan, status: st } = a
  const p = st.portion

  if (st.finished) {
    return (
      <Card variant="gold" style={{ marginHorizontal: gutter, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name="khatam" size={48} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading" weight="bold">
              {t({ en: 'Khatm complete, mā shāʾ Allāh!', bn: 'খতম সম্পূর্ণ, মাশাআল্লাহ!', ar: 'تمّت الختمة، ما شاء الله!' })}
            </Txt>
            <Txt variant="caption" tone="muted">
              {t({ en: 'May Allah accept it. Start another when you are ready.', bn: 'আল্লাহ কবুল করুন। প্রস্তুত হলে আরেকটি শুরু করুন।', ar: 'تقبّلها الله. ابدأ ختمة أخرى متى شئت.' })}
            </Txt>
          </View>
        </View>
        <Button label={t({ en: 'Plan a new khatm', bn: 'নতুন খতম পরিকল্পনা', ar: 'خطّط لختمة جديدة' })} onPress={() => archive(plan.id)} />
      </Card>
    )
  }

  return (
    <View style={{ gap: space.md }}>
      <Card variant="accent" style={{ marginHorizontal: gutter, gap: space.xs }}>
        <Txt variant="micro" weight="bold" tone="primary" style={{ textTransform: 'uppercase' }}>
          {st.notStarted ? t({ en: `Starts ${plan.start}`, bn: `শুরু ${plan.start}`, ar: `يبدأ ${plan.start}` }) : t({ en: "Today's portion", bn: 'আজকের অংশ', ar: 'ورد اليوم' })}
          {' · '}
          {t({ en: `Day ${Math.min(st.dayIndex + 1, plan.days)} of ${plan.days}`, bn: `${n(plan.days)} দিনের ${n(Math.min(st.dayIndex + 1, plan.days))} তম দিন`, ar: `اليوم ${n(Math.min(st.dayIndex + 1, plan.days))} من ${n(plan.days)}` })}
        </Txt>
        {p ? (
          <>
            <Txt variant="heading" script="display" weight="bold">
              {juzLabel(t, n, p)}
            </Txt>
            <Txt variant="callout">{rangeLabel(lang, n, p)}</Txt>
            <Txt variant="caption" tone="muted">
              {t({ en: `${p.ayahs} ayahs`, bn: `${n(p.ayahs)}টি আয়াত`, ar: `${n(p.ayahs)} آية` })} · {minutesLabel(t, n, p)}
              {st.rebalanced ? ` · ${t({ en: 're-balanced to catch up', bn: 'পূরণ করতে নতুন করে সাজানো', ar: 'أُعيد توزيعه للّحاق' })}` : ''}
            </Txt>
            <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
              <Button label={t({ en: 'Read now', bn: 'এখনই পড়ুন', ar: 'اقرأ الآن' })} icon="book" onPress={() => readNow(a)} />
              <Button
                label={t({ en: 'Mark read', bn: 'পড়া হয়েছে', ar: 'تمت القراءة' })}
                kind="secondary"
                icon="check"
                haptics={false}
                onPress={() => {
                  if (markPortionRead(a)) haptic.success()
                }}
              />
            </View>
            <Txt variant="micro" tone="muted" style={{ marginTop: space.xs }}>
              {t({ en: 'Reading in the reader ticks this off by itself.', bn: 'রিডারে পড়লে এটি নিজে থেকেই টিক পড়ে।', ar: 'تُسجَّل قراءتك في القارئ تلقائيًا.' })}
            </Txt>
          </>
        ) : (
          <>
            <Txt variant="subheading" weight="bold" tone="primary">
              {t({ en: 'Today is complete. Well done.', bn: 'আজকের অংশ সম্পন্ন। মাশাআল্লাহ।', ar: 'اكتمل ورد اليوم. أحسنت.' })}
            </Txt>
            <Txt variant="caption" tone="muted">
              {st.aheadDays > 0 ? t({ en: `You are ${st.aheadDays} day${st.aheadDays === 1 ? '' : 's'} ahead of schedule.`, bn: `আপনি সময়সূচির ${n(st.aheadDays)} দিন এগিয়ে।`, ar: `أنت متقدم على الخطة بـ${n(st.aheadDays)} يومًا.` }) : t({ en: 'Come back tomorrow for the next portion.', bn: 'পরের অংশের জন্য আগামীকাল আসুন।', ar: 'عُد غدًا للورد التالي.' })}
            </Txt>
            <View style={{ alignItems: 'flex-start', marginTop: space.sm }}>
              <Button label={t({ en: 'Keep reading ahead', bn: 'এগিয়ে পড়তে থাকুন', ar: 'تابع القراءة' })} kind="secondary" size="sm" icon="book" onPress={() => readFrom(plan.doneOrd)} />
            </View>
          </>
        )}
      </Card>

      {st.behindDays > 0 || st.overdue ? (
        <Card variant="gold" style={{ marginHorizontal: gutter, gap: space.xs }}>
          <Txt variant="callout" weight="bold">
            {st.overdue ? t({ en: 'Your plan has passed its end date', bn: 'পরিকল্পনার সময় শেষ হয়ে গেছে', ar: 'تجاوزت خطتك تاريخ انتهائها' }) : t({ en: `${st.behindDays} day${st.behindDays === 1 ? '' : 's'} behind, no worry, catch up gently.`, bn: `${n(st.behindDays)} দিন পিছিয়ে, চিন্তা নেই, ধীরে ধীরে পূরণ করুন।`, ar: `متأخر ${n(st.behindDays)} يومًا، لا بأس، تدارك ذلك بهدوء.` })}
          </Txt>
          {!st.overdue ? (
            <Txt variant="caption" tone="muted">
              {t({ en: `The ${st.remainingAyahs.toLocaleString()} ayahs left are spread over the ${st.remainingDays} day${st.remainingDays === 1 ? '' : 's'} that remain, so today's portion is a little bigger.`, bn: `বাকি ${n(st.remainingAyahs)}টি আয়াত অবশিষ্ট ${n(st.remainingDays)} দিনে ভাগ করা হয়েছে, তাই আজকের অংশ একটু বড়।`, ar: `وُزّعت الآيات المتبقية (${n(st.remainingAyahs)}) على الأيام الـ${n(st.remainingDays)} الباقية، لذا ورد اليوم أكبر قليلًا.` })}
            </Txt>
          ) : null}
          <Txt variant="caption" tone="muted">
            {t({ en: `Or add ${Math.max(1, st.extendBy)} day${st.extendBy === 1 ? '' : 's'} and keep your original pace.`, bn: `অথবা ${n(Math.max(1, st.extendBy))} দিন বাড়িয়ে আগের গতিতে চলুন।`, ar: `أو أضف ${n(Math.max(1, st.extendBy))} يومًا وحافظ على وتيرتك.` })}
          </Txt>
          <View style={{ alignItems: 'flex-start', marginTop: space.sm }}>
            <Button
              label={t({ en: `Add ${Math.max(1, st.extendBy)} days`, bn: `${n(Math.max(1, st.extendBy))} দিন যোগ করুন`, ar: `أضف ${n(Math.max(1, st.extendBy))} يومًا` })}
              kind="secondary"
              size="sm"
              onPress={() => {
                extend(plan.id, Math.max(1, st.extendBy))
                haptic.success()
              }}
            />
          </View>
        </Card>
      ) : null}
    </View>
  )
}

function Summary({ a }: { a: ActivePlan }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const { plan, status: st } = a
  return (
    <Card style={{ marginHorizontal: gutter }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Txt variant="title" script="display" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>
          {n(st.percent)}%
        </Txt>
        <Txt variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {t({ en: `${st.remainingAyahs.toLocaleString()} ayahs left`, bn: `${n(st.remainingAyahs)}টি আয়াত বাকি`, ar: `بقيت ${n(st.remainingAyahs)} آية` })}
        </Txt>
      </View>
      <AnimatedBar value={plan.doneOrd / TOTAL_AYAHS} height={8} color={c.primary} track={c.muted} style={{ marginTop: space.sm }} />
    </Card>
  )
}

export function PlanScreen() {
  const { t } = useI18n()
  const tabInset = useTabBarInset(60)
  const ready = useMounted()
  const a = useActivePlan()
  const archive = usePlans((s) => s.archive)
  const remove = usePlans((s) => s.remove)
  const plans = usePlans((s) => s.plans)
  const restore = usePlans((s) => s.restore)
  const [creating, setCreating] = useState(false)
  const title = t({ en: 'Reading plan', bn: 'পাঠ পরিকল্পনা', ar: 'خطة القراءة' })
  if (!ready) return <LoadingView />

  const confirm = (title: string, body: string, action: string, go: () => void) => {
    if (Platform.OS === 'web') return go()
    Alert.alert(title, body, [
      { text: t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }), style: 'cancel' },
      { text: action, style: 'destructive', onPress: go },
    ])
  }
  const past = plans.filter((p) => p.id !== a?.plan.id)

  return (
    <>
      <Stack.Screen options={{ title }} />
      <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: tabInset + 80 }} showsVerticalScrollIndicator={false}>
        <FeatureHero icon="khatam" arabic="الختمة" eyebrow={t({ en: 'One portion a day', bn: 'প্রতিদিন একটি অংশ', ar: 'ورد كل يوم' })} title={title} subtitle={t({ en: 'Pick a pace. Your reading in the reader ticks each portion off, and a missed day just re-balances the rest.', bn: 'গতি বেছে নিন। রিডারে পড়লেই অংশ টিক পড়ে; দিন বাদ গেলে বাকিটা নতুন করে সাজানো হয়।', ar: 'اختر وتيرتك. قراءتك في القارئ تُسجَّل تلقائيًا، وإن فاتك يوم أُعيد توزيع الباقي.' })} />
        <View style={{ gap: space.lg, marginTop: space.lg }}>
          {a && !creating ? (
            <>
              <Animated.View entering={enter(1)}>
                <Summary a={a} />
              </Animated.View>
              <Animated.View entering={enter(2)}>
                <Today a={a} />
              </Animated.View>
              <Animated.View entering={enter(3)}>
                <SectionHeader title={t({ en: 'Progress calendar', bn: 'অগ্রগতির ক্যালেন্ডার', ar: 'تقويم التقدّم' })} />
                <PlanCalendar a={a} />
              </Animated.View>
            </>
          ) : (
            <Animated.View entering={enter(1)}>
              <PlanPicker onStarted={() => setCreating(false)} />
              {a ? (
                <View style={{ alignItems: 'center', marginTop: space.sm }}>
                  <Button label={t({ en: 'Back to my current plan', bn: 'চলমান পরিকল্পনায় ফিরুন', ar: 'العودة إلى خطتي الحالية' })} kind="ghost" size="sm" onPress={() => setCreating(false)} />
                </View>
              ) : null}
            </Animated.View>
          )}

          <Animated.View entering={enter(4)}>
            <SectionHeader title={t({ en: 'Reminder', bn: 'রিমাইন্ডার', ar: 'التذكير' })} />
            <PlanReminder />
          </Animated.View>

          {a && !creating ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: gutter }}>
              <Button label={t({ en: 'Start a different plan', bn: 'ভিন্ন পরিকল্পনা শুরু করুন', ar: 'ابدأ خطة أخرى' })} kind="ghost" size="sm" onPress={() => setCreating(true)} />
              <Button label={t({ en: 'Archive', bn: 'আর্কাইভ', ar: 'أرشفة' })} kind="ghost" size="sm" onPress={() => archive(a.plan.id)} />
              <Button
                label={t({ en: 'Delete', bn: 'মুছুন', ar: 'حذف' })}
                kind="ghost"
                size="sm"
                onPress={() => confirm(t({ en: 'Delete this plan?', bn: 'এই পরিকল্পনা মুছবেন?', ar: 'حذف هذه الخطة؟' }), t({ en: 'Its progress will be removed.', bn: 'এর অগ্রগতি মুছে যাবে।', ar: 'سيُحذف تقدّمها.' }), t({ en: 'Delete', bn: 'মুছুন', ar: 'حذف' }), () => remove(a.plan.id))}
              />
            </View>
          ) : null}

          {past.length > 0 ? (
            <Animated.View entering={enter(5)}>
              <SectionHeader title={t({ en: 'Earlier plans', bn: 'আগের পরিকল্পনা', ar: 'الخطط السابقة' })} />
              <Card style={{ marginHorizontal: gutter, gap: space.md }}>
                {past.slice(0, 6).map((p) => (
                  <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <Icon name="khatam" size={28} style={p.finishedAt ? undefined : { opacity: 0.4 }} />
                    <Txt variant="callout" weight="semi" style={{ flex: 1 }}>
                      {t({ en: `${p.days} days · ${p.start}`, bn: `${p.days} দিন · ${p.start}`, ar: `${p.days} يومًا · ${p.start}` })}
                    </Txt>
                    {p.finishedAt ? (
                      <Txt variant="caption" tone="gold" weight="bold">
                        {t({ en: 'Completed', bn: 'সম্পন্ন', ar: 'مكتملة' })}
                      </Txt>
                    ) : (
                      <Button
                        label={t({ en: `Resume · ${Math.round((p.doneOrd / TOTAL_AYAHS) * 100)}%`, bn: `চালু করুন · ${Math.round((p.doneOrd / TOTAL_AYAHS) * 100)}%`, ar: `متابعة · ${Math.round((p.doneOrd / TOTAL_AYAHS) * 100)}%` })}
                        kind="ghost"
                        size="sm"
                        onPress={() => {
                          restore(p.id)
                          setCreating(false)
                        }}
                      />
                    )}
                  </View>
                ))}
              </Card>
            </Animated.View>
          ) : null}
        </View>
      </Animated.ScrollView>
    </>
  )
}
