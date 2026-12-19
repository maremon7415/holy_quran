import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeIn, FadeInDown, SlideInRight, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useHifz } from '@shared/lib/stores/hifz'
import { useReader } from '@shared/lib/stores/reader'
import { formatInterval, previewInterval, GRADES, DAY, type Grade } from '@shared/lib/hifz/srs'
import { hiddenSet, tokenize } from '@shared/lib/hifz/words'
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { Host, Switch } from '@expo/ui'
import { Button, Card, GirihPattern, Glass, GlassGroup, Glyph, IconButton, LoadingView, PressableScale, StateView, Txt } from '@/components/ui'
import { liquidGlass } from '@/components/ui/glass'
import { GlassPill } from '../_shared/glass-controls'
import { Segmented } from '../_shared/segmented'
import { useI18n } from '@/hooks/use-i18n'
import { useVerse } from '@/data/queries'
import { buildReviewQueue, bump, emptyTally, nextDue, rangeKeys, recallRate, requeue, startFade, type SessionMode, type Tally } from '@/features/hifz/queue'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'
import { GoalRing } from '../journey/goal-ring'
import { StarBurst } from './burst'
import { WordChips } from './word-chips'

const GOLD = '#f6dc90'
const GRADE_HAPTIC: Record<Grade, () => void> = { 0: haptic.warn, 1: haptic.tap, 2: haptic.firm, 3: haptic.success }

export function HifzReviewScreen() {
  const p = useLocalSearchParams<{ mode?: string; surah?: string; from?: string; to?: string; all?: string }>()
  const mode: SessionMode = p.mode === 'learn' ? 'learn' : 'review'
  const cards = useHifz.getState().cards
  const [startedAt] = useState(() => Date.now())
  const initial = useMemo(() => {
    if (mode === 'learn') return rangeKeys(+(p.surah ?? 112), +(p.from ?? 1), +(p.to ?? 4))
    const surah = p.surah ? +p.surah : null
    if (p.all && surah) return Object.keys(cards).filter((k) => +k.split(':')[0] === surah).sort((a, b) => +a.split(':')[1] - +b.split(':')[1]).slice(0, 30)
    const q = buildReviewQueue(cards, startedAt, 20)
    return surah ? q.filter((k) => +k.split(':')[0] === surah) : q
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <Session initial={initial} mode={mode} />
}

function Session({ initial, mode }: { initial: string[]; mode: SessionMode }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const reduced = useReducedMotion()
  const hints = useHifz((s) => s.prefs.hints)
  const setPrefs = useHifz((s) => s.setPrefs)
  const font = useReader((s) => s.arabicFont)
  const [queue, setQueue] = useState(initial)
  const [idx, setIdx] = useState(0)
  const [fade, setFade] = useState(() => startFade(mode))
  const [shown, setShown] = useState<Set<number>>(() => new Set())
  const [tally, setTally] = useState<Tally>(emptyTally)
  const [done, setDone] = useState(false)
  const [banner, setBanner] = useState<string | null>(null)
  const [burst, setBurst] = useState(0)
  const seen = useRef(new Set<string>())
  const started = useRef(Date.now())

  const key = queue[idx]
  const [s, a] = key ? key.split(':').map(Number) : [1, 1]
  const { data: v, isPending } = useVerse(s, a)
  const nextKey = queue[idx + 1]
  useVerse(...((nextKey ? nextKey.split(':').map(Number) : [s, a]) as [number, number]))
  const words = useMemo(() => (v ? tokenize(v.ar) : []), [v])
  const hiddenBase = useMemo(() => hiddenSet(words.length, fade, s * 31 + a), [words.length, fade, s, a])
  const hidden = useMemo(() => {
    const h = new Set(hiddenBase)
    shown.forEach((i) => h.delete(i))
    return h
  }, [hiddenBase, shown])
  const allShown = hidden.size === 0 && words.length > 0
  const card = useHifz((st) => (key ? st.cards[key] : undefined))

  const prog = useSharedValue(0)
  useEffect(() => {
    prog.value = reduced ? withTiming(idx / Math.max(1, queue.length)) : withSpring(idx / Math.max(1, queue.length), spring.soft)
  }, [idx, queue.length, prog, reduced])
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: (-(1 - prog.value) * 50 + '%') as never }, { scaleX: Math.max(0.001, prog.value) }] }))

  const reset = useCallback(() => {
    setShown(new Set())
    setFade(startFade(mode))
  }, [mode])

  const reveal = (i: number) => setShown((x) => new Set(x).add(i))
  const revealAll = () => {
    haptic.tap()
    setShown(new Set(words.map((_, i) => i)))
  }

  const grade = (g: Grade) => {
    GRADE_HAPTIC[g]()
    const store = useHifz.getState()
    store.grade([key], g)
    setTally((x) => bump(x, g))
    const ch = chapters[s - 1]
    const after = useHifz.getState()
    const full = Array.from({ length: ch.versesCount }, (_, i) => after.cards[`${s}:${i + 1}`]).every((x) => x && x.reps > 0)
    const id = `surah-${s}`
    if (g > 0 && full && !after.milestones.includes(id)) {
      after.addMilestone(id)
      setBanner(t({ en: `Surah ${ch.nameSimple} memorised, mā shāʾ Allāh!`, bn: `সূরা ${surahNamesBn[s - 1]} মুখস্থ, মাশাআল্লাহ!`, ar: `أتممت حفظ سورة ${ch.nameArabic}، ما شاء الله!` }))
      setBurst((b) => b + 1)
      haptic.success()
    }
    const q = requeue(queue, idx, g, seen.current)
    if (idx + 1 >= q.length) {
      setQueue(q)
      setDone(true)
      setBurst((b) => b + 1)
      return
    }
    setQueue(q)
    setIdx(idx + 1)
    reset()
  }

  const surahName = (id: number) => (lang === 'bn' ? surahNamesBn[id - 1] : lang === 'ar' ? chapters[id - 1].nameArabic : chapters[id - 1].nameSimple)

  if (!initial.length) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <StateView icon="hifz" title={t({ en: 'All caught up', bn: 'সব রিভিউ শেষ', ar: 'لا مراجعات معلّقة' })} body={t({ en: 'Nothing is due right now. Learn something new or come back later.', bn: 'এখন কিছু রিভিউয়ের বাকি নেই। নতুন কিছু শিখুন বা পরে আসুন।', ar: 'لا شيء مستحق الآن. تعلّم جديدًا أو عد لاحقًا.' })} action={t({ en: 'Back to Hifz', bn: 'হিফজে ফিরুন', ar: 'العودة للحفظ' })} onAction={() => router.back()} />
      </View>
    )
  }

  if (done) return <Summary tally={tally} mode={mode} started={started.current} burst={burst} onClose={() => router.back()} />

  const size = Math.min(32, useReader.getState().arabicSize)
  const prompt = t({ en: 'Recite the ayah, then reveal to check', bn: 'আয়াতটি তিলাওয়াত করুন, তারপর দেখে নিন', ar: 'اتلُ الآية ثم اكشفها للتحقق' })
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: gutter, paddingBottom: space.md, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconButton icon="close" label={t({ en: 'End session', bn: 'সেশন শেষ', ar: 'إنهاء الجلسة' })} size={38} onPress={() => router.back()} />
          <View style={{ flex: 1 }}>
            <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: queue.length, now: idx }} style={{ height: 8, borderRadius: 4, backgroundColor: c.muted, overflow: 'hidden' }}>
              <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: c.primary }, bar]} />
            </View>
          </View>
          <Txt variant="caption" weight="bold" tone="muted" style={{ fontVariant: ['tabular-nums'], minWidth: 44, textAlign: 'right' }}>
            {n(idx + 1)}/{n(queue.length)}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt variant="caption" weight="bold" tone="gold" style={{ textTransform: lang === 'en' ? 'uppercase' : 'none' }}>
            {mode === 'learn' ? t({ en: 'Learning', bn: 'শিখছেন', ar: 'تعلّم' }) : t({ en: 'Review', bn: 'রিভিউ', ar: 'مراجعة' })}
          </Txt>
          <GlassPill variant="regular" onHero={false} height={38} accessibilityLabel={t({ en: 'Toggle first-letter hints', bn: 'প্রথম অক্ষরের ইঙ্গিত', ar: 'تلميح الحرف الأول' })} style={undefined}>
            <Glyph name={hints ? 'eye' : 'eyeOff'} size={14} color={hints ? c.primary : c.mutedForeground} />
            <Txt variant="caption" weight="semi" color={hints ? c.foreground : c.mutedForeground}>
              {t({ en: 'Hints', bn: 'ইঙ্গিত', ar: 'تلميحات' })}
            </Txt>
            <Host matchContents colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary}>
              <Switch value={hints} onValueChange={(v) => { haptic.select(); setPrefs({ hints: v }) }} />
            </Host>
          </GlassPill>
        </View>
      </View>

      {banner ? (
        <Animated.View entering={FadeInDown.springify()} style={{ marginHorizontal: gutter, marginBottom: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: c.goldSoft, borderWidth: 1, borderColor: c.gold }}>
          <Txt variant="callout" weight="bold" tone="gold" center>
            {banner}
          </Txt>
        </Animated.View>
      ) : null}

      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: insets.bottom + 190 }} showsVerticalScrollIndicator={false}>
        <Animated.View key={`${idx}-${key}`} entering={reduced ? FadeIn : SlideInRight.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness)}>
          <Card pad={space.xl} style={{ overflow: 'hidden', minHeight: 220 }}>
            <View style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
              <GirihPattern color={c.primary} opacity={0.08} size={110} />
            </View>
            <View style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.accent, paddingHorizontal: space.md, height: 28, borderRadius: radius.pill, marginBottom: space.lg }}>
              <Txt variant="caption" weight="bold" tone="accent">
                {surahName(s)} · {n(s)}:{n(a)}
              </Txt>
            </View>
            {isPending || !v ? (
              <LoadingView />
            ) : (
              <WordChips words={words} hidden={hidden} hint={hints} font={font} size={size} onReveal={reveal} />
            )}
            {v && !allShown ? (
              <Txt variant="caption" tone="muted" center style={{ marginTop: space.lg }}>
                {prompt}
              </Txt>
            ) : null}
            {v ? (
              <Animated.View key={allShown ? 'full' : 'hint'} entering={FadeIn.duration(220)} style={{ marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: c.border }}>
                <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'} tone="muted" center>
                  {lang === 'bn' ? v.bn ?? v.en : v.en}
                </Txt>
              </Animated.View>
            ) : null}
          </Card>
        </Animated.View>

        {mode === 'learn' && v ? (
          <View style={{ marginTop: space.lg }}>
            <Segmented<string>
              value={String(fade)}
              onChange={(x) => {
                setShown(new Set())
                setFade(+x)
              }}
              options={[
                { value: '0', label: t({ en: 'Read', bn: 'পড়ুন', ar: 'اقرأ' }) },
                { value: '50', label: t({ en: 'Half hidden', bn: 'অর্ধেক', ar: 'نصف' }) },
                { value: '100', label: t({ en: 'Recall', bn: 'স্মরণ', ar: 'استذكار' }) },
              ]}
            />
          </View>
        ) : null}
      </ScrollView>

      {/* floating action bar: Liquid Glass on iOS 26, frosted/tonal elsewhere; the card scrolls beneath it */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.md, paddingBottom: Math.max(insets.bottom, space.md) }}>
        <Glass variant="regular" style={{ borderRadius: radius.xxl, borderCurve: 'continuous', padding: space.md, gap: space.sm }}>
          {!allShown ? (
            <Button label={t({ en: 'Reveal', bn: 'দেখুন', ar: 'إظهار' })} icon="eye" size="lg" haptics={false} onPress={revealAll} disabled={!v} />
          ) : (
            <Animated.View entering={FadeInDown.springify().damping(spring.soft.damping)} style={{ gap: space.sm }}>
              <Txt variant="caption" tone="muted" center>
                {t({ en: 'How well did you recall it?', bn: 'কতটা মনে ছিল?', ar: 'ما مدى استذكارك؟' })}
              </Txt>
              <GlassGroup spacing={8} style={{ flexDirection: 'row', gap: space.sm }}>
                {GRADES.map((gr) => {
                  const col = [c.destructive, c.gold, c.primary, c.primary][gr.g]
                  const interval = formatInterval(previewInterval(card, gr.g), lang)
                  return (
                    <PressableScale key={gr.g} haptics={false} scaleTo={liquidGlass ? 0.97 : 0.94} onPress={() => grade(gr.g)} accessibilityLabel={`${t(gr)}, ${interval}`} style={{ flex: 1, minHeight: 64, borderRadius: radius.lg }}>
                      <Glass variant="regular" interactive tint={col} pointerEvents="none" style={[{ flex: 1, minHeight: 64, borderRadius: radius.lg, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm }, !liquidGlass && { backgroundColor: c.card, borderWidth: 1.5, borderColor: col }]}>
                        <Txt variant="callout" weight="bold" color={col}>
                          {t(gr)}
                        </Txt>
                        <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
                          {interval}
                        </Txt>
                      </Glass>
                    </PressableScale>
                  )
                })}
              </GlassGroup>
            </Animated.View>
          )}
        </Glass>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', top: '40%', left: 0, right: 0, alignItems: 'center' }}>
        <StarBurst trigger={burst} color={c.gold} />
      </View>
    </View>
  )
}

function Summary({ tally, mode, started, burst, onClose }: { tally: Tally; mode: SessionMode; started: number; burst: number; onClose: () => void }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const insets = useSafeAreaInsets()
  const total = tally.again + tally.hard + tally.good + tally.easy
  const rate = recallRate(tally)
  const [nowTs] = useState(() => Date.now())
  const mins = Math.max(1, Math.round((nowTs - started) / 60000))
  const nd = nextDue(useHifz.getState().cards, nowTs)
  const rows: { label: string; v: number; col: string }[] = [
    { label: t({ en: 'Again', bn: 'আবার', ar: 'مرة أخرى' }), v: tally.again, col: c.destructive },
    { label: t({ en: 'Hard', bn: 'কঠিন', ar: 'صعب' }), v: tally.hard, col: c.gold },
    { label: t({ en: 'Good', bn: 'ভালো', ar: 'جيد' }), v: tally.good, col: c.primary },
    { label: t({ en: 'Easy', bn: 'সহজ', ar: 'سهل' }), v: tally.easy, col: c.primary },
  ]
  useEffect(() => {
    haptic.success()
  }, [])
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={{ height: 330, overflow: 'hidden', borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', paddingTop: insets.top }}>
        <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <GirihPattern color={GOLD} opacity={0.13} size={96} />
        <Animated.View entering={FadeIn.delay(100)}>
          <GoalRing pct={rate} size={150} stroke={12} track="rgba(255,255,255,0.18)" from={GOLD} to="#ffffff">
            <Txt variant="hero" script="display" weight="bold" color="#ffffff" style={{ fontVariant: ['tabular-nums'] }}>
              {n(Math.round(rate * 100))}%
            </Txt>
            <Txt variant="micro" color="rgba(255,255,255,0.75)">
              {t({ en: 'RECALLED', bn: 'মনে ছিল', ar: 'استذكار' })}
            </Txt>
          </GoalRing>
        </Animated.View>
        <View style={{ position: 'absolute', top: '48%' }}>
          <StarBurst trigger={burst} color={GOLD} radius={150} />
        </View>
      </View>
      <View style={{ flex: 1, padding: gutter, gap: space.lg }}>
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Txt variant="title" script="display" weight="bold" center accessibilityRole="header">
            {mode === 'learn' ? t({ en: 'Beautiful progress', bn: 'চমৎকার অগ্রগতি', ar: 'تقدّم رائع' }) : t({ en: 'Session complete', bn: 'সেশন সম্পন্ন', ar: 'اكتملت الجلسة' })}
          </Txt>
          <Txt variant="callout" tone="muted" center style={{ marginTop: 4 }}>
            {t({ en: `${total} ayahs in ${mins} min.`, bn: `${n(mins)} মিনিটে ${n(total)}টি আয়াত।`, ar: `${n(total)} آية في ${n(mins)} دقيقة.` })}
            {nd ? ` ${t({ en: `Next review in ${formatInterval((nd - nowTs) / DAY, 'en')}.`, bn: `পরবর্তী রিভিউ ${formatInterval((nd - nowTs) / DAY, 'bn')} পরে।`, ar: `المراجعة التالية بعد ${formatInterval((nd - nowTs) / DAY, 'ar')}.` })}` : ''}
          </Txt>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(300).springify()} style={{ flexDirection: 'row', gap: space.sm }}>
          {rows.map((r) => (
            <Card key={r.label} pad={space.md} style={{ flex: 1, alignItems: 'center' }}>
              <Txt variant="heading" script="display" weight="bold" color={r.col} style={{ fontVariant: ['tabular-nums'] }}>
                {n(r.v)}
              </Txt>
              <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
                {r.label}
              </Txt>
            </Card>
          ))}
        </Animated.View>
        <View style={{ flex: 1 }} />
        <Animated.View entering={FadeInDown.delay(400).springify()} style={{ paddingBottom: insets.bottom }}>
          <Button label={t({ en: 'Done', bn: 'সম্পন্ন', ar: 'تم' })} size="lg" onPress={onClose} />
        </Animated.View>
      </View>
    </View>
  )
}
