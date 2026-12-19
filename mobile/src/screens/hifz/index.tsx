import { memo, useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Host, Picker } from '@expo/ui'
import { useHifz, hifzStreak } from '@shared/lib/stores/hifz'
import { dueCards, formatInterval, DAY } from '@shared/lib/hifz/srs'
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { Button, Card, Chip, GirihPattern, Glyph, Icon, IconButton, PressCard, PressableScale, SectionHeader, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { nextDue } from '@/features/hifz/queue'
import { surahMemory, type SurahMemory } from '@/features/journey/stats'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { AnimatedBar, useCountUp } from '../_shared/glass-controls'

const GOLD = '#f6dc90'
const QUICK = [1, 112, 113, 114, 111, 110, 109, 108, 107, 105, 103, 102, 99]
const COUNTS = chapters.map((c) => c.versesCount)
const enter = (i: number) => FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness).delay(stagger(i, 55))

function useName() {
  const { lang } = useI18n()
  return (s: number) => (lang === 'bn' ? surahNamesBn[s - 1] : lang === 'ar' ? chapters[s - 1].nameArabic : chapters[s - 1].nameSimple)
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const { c } = useTheme()
  const { n } = useI18n()
  return (
    <View style={{ flex: 1 }}>
      <Txt variant="micro" tone="muted" style={{ marginBottom: 6 }}>
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.secondary, borderRadius: radius.pill, padding: 3 }}>
        <IconButton icon="minus" size={34} tone="clear" label={`${label} −`} haptics="select" disabled={value <= min} onPress={() => onChange(Math.max(min, value - 1))} />
        <Txt variant="subheading" weight="bold" center style={{ flex: 1, fontVariant: ['tabular-nums'] }}>
          {n(value)}
        </Txt>
        <IconButton icon="plus" size={34} tone="clear" label={`${label} +`} haptics="select" disabled={value >= max} onPress={() => onChange(Math.min(max, value + 1))} />
      </View>
    </View>
  )
}

const MemRow = memo(function MemRow({ m }: { m: SurahMemory }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const name = useName()
  const ch = chapters[m.surah - 1]
  const known = m.known / m.total
  const learning = m.learning / m.total
  const go = () => router.push({ pathname: '/hifz/review', params: m.due > 0 ? { mode: 'review', surah: String(m.surah) } : { mode: 'review', surah: String(m.surah), all: '1' } })
  return (
    <PressCard pad={space.md} onPress={go} accessibilityLabel={`${name(m.surah)}, ${m.known} / ${m.total}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="caption" weight="bold" tone="accent" style={{ fontVariant: ['tabular-nums'] }}>
            {n(m.surah)}
          </Txt>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt variant="callout" weight="bold" numberOfLines={1} style={{ flex: 1 }}>
              {name(m.surah)}
            </Txt>
            <Txt variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
              {n(m.known)}/{n(ch.versesCount)}
            </Txt>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: c.muted, marginTop: 8, overflow: 'hidden' }}>
            <AnimatedBar value={known + learning} height={6} color={c.gold} track="transparent" delay={80} style={{ position: 'absolute', left: 0, right: 0, opacity: 0.7 }} />
            <AnimatedBar value={known} height={6} color={c.primary} track="transparent" style={{ position: 'absolute', left: 0, right: 0 }} />
          </View>
        </View>
        {m.due > 0 ? (
          <View style={{ paddingHorizontal: 8, height: 24, borderRadius: 12, backgroundColor: c.goldSoft, justifyContent: 'center' }}>
            <Txt variant="micro" weight="bold" tone="gold" style={{ letterSpacing: 0 }}>
              {n(m.due)} {t({ en: 'due', bn: 'বাকি', ar: 'مستحق' })}
            </Txt>
          </View>
        ) : null}
        <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
      </View>
    </PressCard>
  )
})

export function HifzScreen() {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const name = useName()
  const cards = useHifz((s) => s.cards)
  const log = useHifz((s) => s.log)
  const prefs = useHifz((s) => s.prefs)
  const setPrefs = useHifz((s) => s.setPrefs)
  const [now] = useState(() => Date.now())
  const due = useMemo(() => dueCards(cards, now).length, [cards, now])
  const total = Object.keys(cards).length
  const shownDue = useCountUp(due)
  const mem = useMemo(() => surahMemory(cards, COUNTS, now), [cards, now])
  const nd = nextDue(cards, now)
  const ch = chapters[prefs.surah - 1]
  const to = Math.min(prefs.to, ch.versesCount)
  const from = Math.min(prefs.from, to)

  const pick = (s: number) => {
    setPrefs({ surah: s, from: 1, to: Math.min(chapters[s - 1].versesCount, 8) })
  }
  const learn = () => router.push({ pathname: '/hifz/review', params: { mode: 'learn', surah: String(prefs.surah), from: String(from), to: String(to) } })
  const review = () => router.push({ pathname: '/hifz/review', params: { mode: 'review' } })

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 60, paddingTop: space.md }} showsVerticalScrollIndicator={false}>
      <Animated.View entering={enter(0)} style={{ marginHorizontal: gutter, borderRadius: radius.xxl, overflow: 'hidden', borderCurve: 'continuous' }}>
        <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <GirihPattern color={GOLD} opacity={0.13} size={96} />
        <View style={{ padding: space.xl, gap: space.md }}>
          <Txt variant="caption" weight="bold" color={GOLD} style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
            {t({ en: 'Due for review', bn: 'রিভিউয়ের জন্য', ar: 'مستحقة للمراجعة' })}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
            <Txt variant="hero" script="display" weight="bold" color="#ffffff" style={{ fontSize: 56, lineHeight: 60, fontVariant: ['tabular-nums'] }}>
              {n(shownDue)}
            </Txt>
            <Txt variant="callout" color="rgba(255,255,255,0.8)" style={{ marginBottom: 8 }}>
              {t({ en: 'ayahs', bn: 'আয়াত', ar: 'آية' })}
            </Txt>
          </View>
          <Txt variant="callout" color="rgba(255,255,255,0.78)">
            {total === 0 ? t({ en: 'Learn your first ayah below, then reviews are scheduled for you.', bn: 'নিচে প্রথম আয়াত শিখুন, রিভিউ নিজে থেকেই সাজানো হবে।', ar: 'تعلّم أول آية أدناه وستُجدول المراجعات تلقائيًا.' }) : due > 0 ? t({ en: 'Strengthen what you have memorised.', bn: 'যা মুখস্থ করেছেন তা মজবুত করুন।', ar: 'ثبّت ما حفظته.' }) : nd ? t({ en: `All caught up. Next review in ${formatInterval((nd - now) / DAY, 'en')}.`, bn: `সব শেষ। পরবর্তী রিভিউ ${formatInterval((nd - now) / DAY, 'bn')} পরে।`, ar: `لا مراجعات الآن. التالية بعد ${formatInterval((nd - now) / DAY, 'ar')}.` }) : ''}
          </Txt>
          {due > 0 ? (
            <PressableScale onPress={review} haptics="firm" accessibilityLabel={t({ en: 'Start review', bn: 'রিভিউ শুরু', ar: 'ابدأ المراجعة' })} style={{ marginTop: space.sm, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: GOLD, borderRadius: radius.pill, paddingHorizontal: space.xl, height: 48 }}>
              <Glyph name="play" size={14} color="#2a2108" />
              <Txt variant="callout" weight="bold" color="#2a2108">
                {t({ en: 'Start review', bn: 'রিভিউ শুরু', ar: 'ابدأ المراجعة' })}
              </Txt>
            </PressableScale>
          ) : null}
        </View>
      </Animated.View>

      <Animated.View entering={enter(1)} style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: gutter, marginTop: space.md }}>
        {[
          { icon: 'hifz' as const, v: n(total), l: t({ en: 'In memory', bn: 'স্মৃতিতে', ar: 'محفوظة' }) },
          { icon: 'streak' as const, v: n(hifzStreak(log)), l: t({ en: 'Day streak', bn: 'দিনের ধারা', ar: 'أيام متتالية' }) },
          { icon: 'sparkle' as const, v: `${n(Math.round((total / 6236) * 1000) / 10)}%`, l: t({ en: 'Of the Quran', bn: 'কুরআনের', ar: 'من القرآن' }) },
        ].map((x) => (
          <Card key={x.icon} pad={space.md} style={{ flex: 1, gap: 2 }}>
            <Icon name={x.icon} size={26} />
            <Txt variant="subheading" script="display" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>
              {x.v}
            </Txt>
            <Txt variant="micro" tone="muted" numberOfLines={1} style={{ letterSpacing: 0 }}>
              {x.l}
            </Txt>
          </Card>
        ))}
      </Animated.View>

      <Animated.View entering={enter(2)}>
        <SectionHeader title={t({ en: 'Learn something new', bn: 'নতুন কিছু শিখুন', ar: 'تعلّم جديدًا' })} />
        <Card style={{ marginHorizontal: gutter, gap: space.lg }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            {QUICK.map((s) => (
              <Chip key={s} label={name(s)} selected={prefs.surah === s} onPress={() => pick(s)} />
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt variant="callout" weight="semi">
              {t({ en: 'Surah', bn: 'সূরা', ar: 'السورة' })}
            </Txt>
            <Host matchContents colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary}>
              <Picker selectedValue={prefs.surah} onValueChange={(v) => { haptic.select(); pick(Number(v)) }} appearance="menu" accessibilityLabel={t({ en: 'Surah', bn: 'সূরা', ar: 'السورة' })}>
                {chapters.map((x) => (
                  <Picker.Item key={x.id} value={x.id} label={`${x.id}. ${lang === 'bn' ? surahNamesBn[x.id - 1] : lang === 'ar' ? x.nameArabic : x.nameSimple}`} />
                ))}
              </Picker>
            </Host>
          </View>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Stepper label={t({ en: 'From ayah', bn: 'শুরু আয়াত', ar: 'من الآية' })} value={from} min={1} max={to} onChange={(v) => setPrefs({ from: v })} />
            <Stepper label={t({ en: 'To ayah', bn: 'শেষ আয়াত', ar: 'إلى الآية' })} value={to} min={from} max={ch.versesCount} onChange={(v) => setPrefs({ to: v })} />
          </View>
          <Button label={t({ en: `Learn ${to - from + 1} ayah${to - from ? 's' : ''}`, bn: `${n(to - from + 1)}টি আয়াত শিখুন`, ar: `تعلّم ${n(to - from + 1)} آية` })} icon="book" size="lg" onPress={learn} />
        </Card>
      </Animated.View>

      <Animated.View entering={enter(3)}>
        <SectionHeader title={t({ en: 'Your surahs', bn: 'আপনার সূরা', ar: 'سورك' })} />
        {mem.length === 0 ? (
          <StateView icon="hifz" title={t({ en: 'Begin your hifz journey', bn: 'আপনার হিফজ যাত্রা শুরু করুন', ar: 'ابدأ رحلة الحفظ' })} body={t({ en: 'Start with Al-Ikhlas. Four short ayahs, and we will schedule every review for you.', bn: 'সূরা ইখলাস দিয়ে শুরু করুন। চারটি ছোট আয়াত, রিভিউ আমরাই সাজিয়ে দেব।', ar: 'ابدأ بسورة الإخلاص: أربع آيات قصيرة وسنجدول لك كل المراجعات.' })} action={t({ en: 'Start with Al-Ikhlas', bn: 'ইখলাস দিয়ে শুরু', ar: 'ابدأ بالإخلاص' })} onAction={() => router.push({ pathname: '/hifz/review', params: { mode: 'learn', surah: '112', from: '1', to: '4' } })} />
        ) : (
          <View style={{ paddingHorizontal: gutter, gap: space.sm }}>
            {mem.map((m) => (
              <MemRow key={m.surah} m={m} />
            ))}
          </View>
        )}
      </Animated.View>
    </ScrollView>
  )
}
