/* eslint-disable react-hooks/immutability -- Reanimated shared values are written from handlers by design */
import { useEffect, useMemo, useRef, useState } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { calmIn } from '@/theme/motion'
import { arabicLetters, type ArabicLetter } from '@shared/data/learn/alphabet'
import { Glyph, Icon, Txt } from '@/components/ui'
import { AnimatedBar, GlassButton } from '../_shared/glass-controls'
import { QuizOption } from '../_shared/quiz-option'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'
import { DisplayArabic } from '../more/kit'
import { useLetterQuiz } from './quiz-store'

const TOTAL = 10
const shuffle = <T,>(a: T[]) => {
  const x = [...a]
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[x[i], x[j]] = [x[j], x[i]]
  }
  return x
}
function makeRound() {
  return shuffle(arabicLetters)
    .slice(0, TOTAL)
    .map((answer) => ({ answer, options: shuffle([answer, ...shuffle(arabicLetters.filter((l) => l.id !== answer.id)).slice(0, 3)]) }))
}

export function QuizScreen() {
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const [round, setRound] = useState(makeRound)
  const [i, setI] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [newBest, setNewBest] = useState(false)
  const best = useLetterQuiz((s) => s.best)
  const record = useLetterQuiz((s) => s.record)
  const done = i >= TOTAL
  const q = round[Math.min(i, TOTAL - 1)]
  const shake = useSharedValue(0)
  const pop = useSharedValue(1)
  const card = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { scale: pop.value }] }))
  const recorded = useRef(false)
  useEffect(() => {
    if (done && !recorded.current) {
      recorded.current = true
      const b = record(score)
      setNewBest(b && score > 0)
      if (score >= 7) haptic.success()
    }
  }, [done, record, score])

  const name = (l: ArabicLetter) => t({ en: l.name.en, bn: l.name.bn, ar: l.name.ar })
  const pick = (l: ArabicLetter) => {
    if (picked) return
    setPicked(l.id)
    const ok = l.id === q.answer.id
    if (ok) {
      setScore((s) => s + 1)
      haptic.success()
      pop.value = withSequence(withSpring(1.08, spring.bouncy), withSpring(1, spring.bouncy))
    } else {
      haptic.warn()
      shake.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 80 }), withTiming(-6, { duration: 70 }), withTiming(0, { duration: 60 }))
    }
    setTimeout(() => {
      setPicked(null)
      setI((x) => x + 1)
    }, ok ? 650 : 1100)
  }
  const again = () => {
    recorded.current = false
    setRound(makeRound())
    setI(0)
    setScore(0)
    setPicked(null)
    setNewBest(false)
  }
  const fullStar = useMemo(() => Math.round((score / TOTAL) * 100), [score])

  if (done)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: gutter, gap: space.lg }}>
        {/* plain View layout (no inset-adjusting scroll view): keep an opaque header so content isn't hidden under it */}
        <Stack.Screen options={{ headerTransparent: false, headerStyle: { backgroundColor: c.background } }} />
        <Animated.View entering={calmIn()} style={{ alignItems: 'center', gap: space.sm }}>
          <Icon name={score >= 8 ? 'khatam' : 'streak'} size={96} />
          <Txt variant="hero" script="display" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>
            {n(score)}/{n(TOTAL)}
          </Txt>
          <Txt variant="subheading" weight="bold" center>
            {score >= 9 ? t({ en: 'MashaAllah — outstanding!', bn: 'মাশাআল্লাহ — অসাধারণ!', ar: 'ما شاء الله — ممتاز!' }) : score >= 6 ? t({ en: 'Well done — keep going', bn: 'চমৎকার — চালিয়ে যান', ar: 'أحسنت — واصل' }) : t({ en: 'A good start — practise again', bn: 'ভালো শুরু — আবার অনুশীলন করুন', ar: 'بداية جيدة — تدرّب مجددًا' })}
          </Txt>
          {newBest ? (
            <Animated.View entering={FadeIn.delay(300)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: c.goldSoft }}>
              <Glyph name="trophy" size={14} color={c.gold} />
              <Txt variant="caption" weight="bold" tone="gold">
                {t({ en: 'New best score', bn: 'নতুন সেরা স্কোর', ar: 'رقم قياسي جديد' })}
              </Txt>
            </Animated.View>
          ) : (
            <Txt variant="caption" tone="muted">
              {t({ en: `Best: ${best}/10 · ${fullStar}% this round`, bn: `সেরা: ${n(best)}/${n(10)} · এই রাউন্ডে ${n(fullStar)}%`, ar: `الأفضل: ${best}/10` })}
            </Txt>
          )}
        </Animated.View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <GlassButton size="md" label={t({ en: 'Play again', bn: 'আবার খেলুন', ar: 'العب مجددًا' })} icon="reset" onPress={again} />
          <GlassButton size="md" tint={c.accent} textColor={c.foreground} solid={c.secondary} label={t({ en: 'Back to letters', bn: 'হরফে ফিরুন', ar: 'العودة' })} onPress={() => router.back()} />
        </View>
      </View>
    )

  return (
    <View style={{ flex: 1, padding: gutter, gap: space.lg }}>
      {/* plain View layout (no inset-adjusting scroll view): keep an opaque header so content isn't hidden under it */}
      <Stack.Screen options={{ headerTransparent: false, headerStyle: { backgroundColor: c.background } }} />
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt variant="caption" weight="bold" tone="muted">
            {t({ en: 'Question', bn: 'প্রশ্ন', ar: 'سؤال' })} {n(i + 1)}/{n(TOTAL)}
          </Txt>
          <Txt variant="caption" weight="bold" tone="primary">
            {t({ en: 'Score', bn: 'স্কোর', ar: 'النتيجة' })} {n(score)}
          </Txt>
        </View>
        <AnimatedBar value={Math.min(i, TOTAL) / TOTAL} height={8} track={c.muted} color={c.primary} />
      </View>
      <Animated.View key={i} entering={FadeInDown.springify().damping(22)} style={[{ alignItems: 'center', justifyContent: 'center', paddingVertical: space.xxl, borderRadius: radius.xxl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }, card]}>
        <DisplayArabic size={104} style={{ marginVertical: -14 }}>
          {q.answer.ar}
        </DisplayArabic>
        <Txt variant="callout" tone="muted" center>
          {t({ en: 'Which letter is this?', bn: 'এটি কোন হরফ?', ar: 'ما هذا الحرف؟' })}
        </Txt>
      </Animated.View>
      <View style={{ gap: space.sm }}>
        {q.options.map((o) => (
          <QuizOption key={`${i}-${o.id}`} label={name(o)} sub={t(o.sound)} lang={lang} state={!picked ? 'idle' : o.id === q.answer.id ? 'right' : picked === o.id ? 'wrong' : 'dim'} disabled={!!picked} onPress={() => pick(o)} />
        ))}
      </View>
    </View>
  )
}
