/* eslint-disable react-hooks/immutability -- Reanimated shared values are written from handlers by design */
import { useCallback, useRef, useState } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { FadeIn, FadeInDown, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import type { AsmaName } from '@shared/data/content/types'
import { GirihPattern, Glyph, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'
import { AnimatedBar, GlassButton } from '../_shared/glass-controls'
import { QuizOption } from '../_shared/quiz-option'
import { ActionPill, DisplayArabic } from '../more/kit'

const shuffled = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
const meaningOf = (a: AsmaName, lang: string) => (lang === 'bn' ? a.bn : lang === 'ar' && a.meaningAr ? a.meaningAr : a.en)
const nameOf = (a: AsmaName, lang: string) => (lang === 'bn' ? a.tlBn : a.tl)

/**
 * Flashcards: swipe right = "I know it", left = "Again" (the card follows the finger, tilts, tints and flies out on
 * the UI thread, with a detent haptic when it crosses the threshold); tap flips it in 3D to the meaning.
 */
export function Flashcards({ names }: { names: AsmaName[] }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const reduced = useReducedMotion()
  const { width } = useWindowDimensions()
  const [deck, setDeck] = useState(names)
  const [i, setI] = useState(0)
  const [known, setKnown] = useState<number[]>([])
    const cur = deck[i % deck.length]
  const x = useSharedValue(0)
  const flip = useSharedValue(0)
  const appear = useSharedValue(1)
  const armed = useSharedValue(0)
  const busy = useSharedValue(0)
  const FLY = width * 1.1

  const advance = useCallback(
    (k: boolean) => {
      setKnown((arr) => (k && !arr.includes(cur.n) ? [...arr, cur.n] : arr))
      setI((v) => (v + 1) % deck.length)
      flip.value = 0
      x.value = 0
      appear.value = 0
      appear.value = reduced ? 1 : withSpring(1, spring.soft)
      busy.value = 0
    },
    [cur.n, deck.length, flip, x, appear, reduced, busy],
  )
  const doFlip = useCallback(() => {
    haptic.select()
    const to = flip.value > 0.5 ? 0 : 1
    flip.value = reduced ? to : withSpring(to, { damping: 26, stiffness: 220, mass: 1 })
  }, [flip, reduced])
  const fling = useCallback(
    (dir: 1 | -1) => {
      if (busy.value) return
      busy.value = 1
      haptic[dir > 0 ? 'success' : 'tap']()
      x.value = withTiming(dir * FLY, { duration: reduced ? 1 : 220 }, (fin) => {
        if (fin) scheduleOnRN(advance, dir > 0)
      })
    },
    [FLY, advance, busy, reduced, x],
  )

  const pan = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .failOffsetY([-18, 18])
    .onChange((e) => {
      if (busy.value) return
      x.value += e.changeX
      const over = Math.abs(x.value) > 90 ? 1 : 0
      if (over !== armed.value) {
        armed.value = over
        if (over) scheduleOnRN(haptic.select)
      }
    })
    .onEnd((e) => {
      if (busy.value) return
      if (Math.abs(x.value) > 90 || Math.abs(e.velocityX) > 900) {
        const dir = x.value + e.velocityX * 0.15 >= 0 ? 1 : -1
        busy.value = 1
        x.value = withTiming(dir * FLY, { duration: 200 }, (fin) => {
          if (fin) scheduleOnRN(advance, dir > 0)
        })
        scheduleOnRN(haptic[dir > 0 ? 'success' : 'tap'])
      } else {
        x.value = withSpring(0, spring.soft)
      }
      armed.value = 0
    })
  const tap = Gesture.Tap()
    .maxDistance(10)
    .onEnd((_e, ok) => {
      if (ok) scheduleOnRN(doFlip)
    })
  const gesture = Gesture.Race(pan, tap)

  const wrap = useAnimatedStyle(() => ({ opacity: appear.value, transform: [{ translateX: x.value }, { rotate: `${interpolate(x.value, [-FLY, 0, FLY], [-16, 0, 16])}deg` }, { scale: 0.94 + appear.value * 0.06 }] }))
  const front = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${flip.value * 180}deg` }], opacity: flip.value < 0.5 ? 1 : 0 }))
  const back = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${flip.value * 180 - 180}deg` }], opacity: flip.value >= 0.5 ? 1 : 0 }))
  const knowTint = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, 120], [0, 1], 'clamp') }))
  const againTint = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-120, 0], [1, 0], 'clamp') }))

  const reshuffle = () => {
    haptic.select()
    setDeck(shuffled(names))
    setI(0)
    flip.value = 0
  }
  const H = 340
  const face = { position: 'absolute', inset: 0, borderRadius: radius.xxl, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous', backfaceVisibility: 'hidden', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: space.xl } as const
  return (
    <View style={{ paddingHorizontal: gutter, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt variant="caption" weight="bold" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {n(i + 1)} / {n(deck.length)}
        </Txt>
        <Txt variant="caption" weight="bold" tone="primary">
          {t({ en: 'Known', bn: 'জানা', ar: 'محفوظ' })}: {n(known.length)}
        </Txt>
        <PressableScale haptics={false} hitSlop={10} onPress={reshuffle} accessibilityLabel={t({ en: 'Shuffle', bn: 'এলোমেলো', ar: 'خلط' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Glyph name="shuffle" size={13} color={c.mutedForeground} weight="semibold" />
          <Txt variant="caption" weight="bold" tone="muted">
            {t({ en: 'Shuffle', bn: 'এলোমেলো', ar: 'خلط' })}
          </Txt>
        </PressableScale>
      </View>
      <AnimatedBar value={(i + 1) / deck.length} track={c.muted} color={c.primary} />
      <GestureDetector gesture={gesture}>
        <Animated.View accessible accessibilityRole="button" accessibilityLabel={`${cur.tl}. ${t({ en: 'Tap to reveal the meaning', bn: 'অর্থ দেখতে ট্যাপ করুন', ar: 'اضغط لإظهار المعنى' })}`} accessibilityActions={[{ name: 'activate' }, { name: 'increment', label: t({ en: 'I know it', bn: 'জানি', ar: 'أعرفه' }) }, { name: 'decrement', label: t({ en: 'Again', bn: 'আবার', ar: 'مرة أخرى' }) }]} onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'increment' ? fling(1) : e.nativeEvent.actionName === 'decrement' ? fling(-1) : doFlip())} style={[{ height: H, marginTop: space.sm }, wrap]}>
          <Animated.View style={[face, { backgroundColor: c.card }, front]}>
            <GirihPattern color={c.gold} opacity={0.1} size={96} />
            <DisplayArabic size={72} style={{ marginVertical: -8 }}>
              {cur.ar}
            </DisplayArabic>
            <View style={{ marginTop: space.lg, paddingHorizontal: space.lg, height: 32, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="caption" weight="bold" tone="muted">
                {t({ en: 'Tap to reveal the meaning', bn: 'অর্থ দেখতে ট্যাপ করুন', ar: 'اضغط لإظهار المعنى' })}
              </Txt>
            </View>
          </Animated.View>
          <Animated.View style={[face, { backgroundColor: c.accent, gap: space.xs }, back]}>
            <DisplayArabic size={44} style={{ marginVertical: -6 }}>
              {cur.ar}
            </DisplayArabic>
            <Txt variant="heading" script="display" weight="bold" center>
              {nameOf(cur, lang)}
            </Txt>
            <Txt variant="subheading" center tone="primary" script={lang === 'bn' ? 'bn' : 'en'}>
              {meaningOf(cur, lang)}
            </Txt>
            {lang === 'en' ? (
              <Txt variant="callout" center tone="gold" script="bn">
                {cur.tlBn} · {cur.bn}
              </Txt>
            ) : null}
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, borderRadius: radius.xxl, borderWidth: 3, borderColor: c.primary, backgroundColor: 'rgba(12,97,73,0.12)', alignItems: 'flex-end', padding: space.lg }, knowTint]}>
            <Glyph name="check" size={26} color={c.primary} weight="bold" />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, borderRadius: radius.xxl, borderWidth: 3, borderColor: c.gold, backgroundColor: 'rgba(200,150,40,0.12)', alignItems: 'flex-start', padding: space.lg }, againTint]}>
            <Glyph name="reset" size={24} color={c.gold} weight="bold" />
          </Animated.View>
        </Animated.View>
      </GestureDetector>
      <Txt variant="micro" tone="muted" center style={{ letterSpacing: 0 }}>
        {t({ en: 'Swipe right if you know it, left to see it again', bn: 'জানলে ডানে, আবার দেখতে বামে সোয়াইপ করুন', ar: 'اسحب لليمين إن عرفته ولليسار للإعادة' })}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <ActionPill glyph="reset" label={t({ en: 'Again', bn: 'আবার', ar: 'مرة أخرى' })} onPress={() => fling(-1)} />
        <View style={{ flex: 1 }}>
          <GlassButton size="md" icon="check" label={t({ en: 'I know it', bn: 'জানি', ar: 'أعرفه' })} onPress={() => fling(1)} haptics={false} />
        </View>
      </View>
    </View>
  )
}

type Round = { target: AsmaName; opts: AsmaName[] }
const makeRound = (names: AsmaName[]): Round => {
  const target = names[Math.floor(Math.random() * names.length)]
  return { target, opts: shuffled([target, ...shuffled(names.filter((x) => x.n !== target.n)).slice(0, 3)]) }
}

/** Quiz: right = the option fills green and pops a check, wrong = it shakes and tints red while the answer lights up. */
export function NamesQuiz({ names }: { names: AsmaName[] }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const [round, setRound] = useState(() => makeRound(names))
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState({ ok: 0, total: 0, streak: 0 })
  const streakPop = useSharedValue(1)
  const answered = useRef(false)
  const answer = (o: AsmaName) => {
    if (picked != null || answered.current) return
    answered.current = true
    setPicked(o.n)
    const ok = o.n === round.target.n
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), total: s.total + 1, streak: ok ? s.streak + 1 : 0 }))
    if (ok) {
      haptic.success()
      streakPop.value = withSequence(withSpring(1.35, spring.bouncy), withSpring(1, spring.bouncy))
    } else haptic.warn()
  }
  const next = () => {
    haptic.tap()
    answered.current = false
    setRound(makeRound(names))
    setPicked(null)
  }
  const sp = useAnimatedStyle(() => ({ transform: [{ scale: streakPop.value }] }))
  return (
    <View style={{ paddingHorizontal: gutter, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt variant="caption" weight="bold" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {t({ en: 'Score', bn: 'স্কোর', ar: 'النتيجة' })}: {n(score.ok)}/{n(score.total)}
        </Txt>
        <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4 }, sp]}>
          <Glyph name="flame" size={13} color={c.gold} />
          <Txt variant="caption" weight="bold" tone="gold">
            {t({ en: 'Streak', bn: 'ধারা', ar: 'التتابع' })}: {n(score.streak)}
          </Txt>
        </Animated.View>
      </View>
      <Animated.View key={round.target.n} entering={FadeInDown.springify().damping(22)} style={{ alignItems: 'center', paddingVertical: space.xl, borderRadius: radius.xxl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, overflow: 'hidden', borderCurve: 'continuous' }}>
        <GirihPattern color={c.gold} opacity={0.09} size={90} />
        <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
          {t({ en: 'What does this Name mean?', bn: 'এই নামের অর্থ কী?', ar: 'ما معنى هذا الاسم؟' })}
        </Txt>
        <DisplayArabic size={68} style={{ marginTop: space.md, marginBottom: -4 }}>
          {round.target.ar}
        </DisplayArabic>
        <View style={{ height: 24, justifyContent: 'center' }}>
          {picked != null ? (
            <Animated.View entering={FadeIn.duration(200)}>
              <Txt variant="subheading" script="display" weight="bold" tone="primary">
                {nameOf(round.target, lang)}
              </Txt>
            </Animated.View>
          ) : null}
        </View>
      </Animated.View>
      <View style={{ gap: space.sm }}>
        {round.opts.map((o) => (
          <QuizOption key={`${round.target.n}-${o.n}`} label={meaningOf(o, lang)} lang={lang} state={picked == null ? 'idle' : o.n === round.target.n ? 'right' : picked === o.n ? 'wrong' : 'dim'} disabled={picked != null} onPress={() => answer(o)} />
        ))}
      </View>
      {picked != null ? (
        <Animated.View entering={FadeInDown.springify().damping(22)}>
          <GlassButton label={t({ en: 'Next Name', bn: 'পরের নাম', ar: 'الاسم التالي' })} icon="arrow.right" onPress={next} haptics={false} />
        </Animated.View>
      ) : null}
    </View>
  )
}
