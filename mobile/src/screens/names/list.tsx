import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { useFocusEffect, router } from 'expo-router'
import Animated, { Easing, FadeIn, FadeInDown, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { LinearGradient } from 'expo-linear-gradient'
import { asmaUlHusna } from '@shared/data/content/asma-ul-husna'
import type { AsmaName } from '@shared/data/content/types'
import { GirihPattern, PressableScale, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { Segmented } from '../_shared/segmented'
import { DisplayArabic, Glow, SearchField, StickyBar, enter, useStickyOffset } from '../more/kit'
import { FlipCard } from './flip-card'
import { Flashcards, NamesQuiz } from './study'

const GAP = space.sm + 2
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u2019'-]/g, '')
type Mode = 'browse' | 'flash' | 'quiz'
type Item = { kind: 'bar' } | { kind: 'hero' } | { kind: 'row'; id: string; names: AsmaName[] } | { kind: 'flash' } | { kind: 'quiz' } | { kind: 'empty' }

export function NamesScreen() {
  const { t, n, lang } = useI18n()
  const [mode, setMode] = useState<Mode>('browse')
  const [q, setQ] = useState('')
  const dq = useDeferredValue(norm(q.trim()))
  const { width } = useWindowDimensions()
  const cols = width >= 700 ? 4 : 3
  const cell = (Math.min(width, 900) - gutter * 2 - GAP * (cols - 1)) / cols
  const offset = useStickyOffset()

  const rows = useMemo(() => {
    if (!dq) return asmaUlHusna
    const asciiN = dq.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    return asmaUlHusna.filter((a) => String(a.n) === asciiN || norm(`${a.tl} ${a.tlBn} ${a.en} ${a.bn} ${a.ar}`).includes(dq))
  }, [dq])

  const [dayIndex] = useState(() => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 864e5) % 99)
  const today = asmaUlHusna[dayIndex]

  const data = useMemo<Item[]>(() => {
    const out: Item[] = [{ kind: 'bar' }]
    if (mode === 'flash') return [...out, { kind: 'flash' }]
    if (mode === 'quiz') return [...out, { kind: 'quiz' }]
    if (!rows.length) return [...out, { kind: 'empty' }]
    for (let i = 0; i < rows.length; i += cols) out.push({ kind: 'row', id: `r${rows[i].n}`, names: rows.slice(i, i + cols) })
    return out
  }, [mode, rows, cols])

  const tr = { details: t({ en: 'Details', bn: 'বিস্তারিত', ar: 'التفاصيل' }), meaning: t({ en: 'Meaning', bn: 'অর্থ', ar: 'المعنى' }) }
  return (
    <FlashList
      data={data}
      keyExtractor={(x) => (x.kind === 'row' ? x.id : x.kind)}
      getItemType={(x) => x.kind}
      stickyHeaderIndices={[0]}
      stickyHeaderConfig={{ offset, useNativeDriver: true }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: 120 }}
      ListHeaderComponent={!dq && mode === 'browse' ? <NameOfDay a={today} /> : <View style={{ height: space.sm }} />}
      renderItem={({ item }) => {
        switch (item.kind) {
          case 'bar':
            return (
              <StickyBar>
                <Segmented<Mode> value={mode} onChange={setMode} options={[{ value: 'browse', label: t({ en: 'Browse', bn: 'সব নাম', ar: 'تصفّح' }) }, { value: 'flash', label: t({ en: 'Flashcards', bn: 'ফ্ল্যাশকার্ড', ar: 'بطاقات' }) }, { value: 'quiz', label: t({ en: 'Quiz', bn: 'কুইজ', ar: 'اختبار' }) }]} />
                {mode === 'browse' ? <SearchField bare value={q} onChangeText={setQ} placeholder={t({ en: 'Search: Rahman, mercy, الرحمن, 12…', bn: 'খুঁজুন: রহমান, দয়া, الرحمن, ১২…', ar: 'ابحث: الرحمن، الرحمة، 12…' })} /> : null}
              </StickyBar>
            )
          case 'row':
            return (
              <View style={{ flexDirection: 'row', gap: GAP, paddingHorizontal: gutter, paddingBottom: GAP, justifyContent: item.names.length < cols ? 'flex-start' : 'center' }}>
                {item.names.map((a, j) => (
                  <FlipCard key={a.slug} a={a} i={j} w={cell} h={cell * 1.28} lang={lang} num={n(a.n)} tr={tr} />
                ))}
              </View>
            )
          case 'flash':
            return <Flashcards names={asmaUlHusna} />
          case 'quiz':
            return <NamesQuiz names={asmaUlHusna} />
          default:
            return <StateView icon="search" title={t({ en: 'No matching name', bn: 'কোনো নাম মেলেনি', ar: 'لا نتائج' })} action={t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })} onAction={() => setQ('')} />
        }
      }}
      ListFooterComponent={
        mode === 'browse' ? (
          <Txt variant="micro" tone="muted" center style={{ marginTop: space.md, paddingHorizontal: gutter }}>
            {t({ en: `${rows.length} of 99 · tap a card to flip it`, bn: `৯৯টির মধ্যে ${n(rows.length)}টি · কার্ডে ট্যাপ করে উল্টান`, ar: `${rows.length} من ٩٩ · اضغط على البطاقة لقلبها` })}
          </Txt>
        ) : null
      }
    />
  )
}

/**
 * Name of the day: the gold Arabic rises out of the green with a spring, a sheen sweeps across it once, and the
 * orb behind it breathes. Tap opens the full sheet.
 */
function NameOfDay({ a }: { a: AsmaName }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const reduced = useReducedMotion()
  const rise = useSharedValue(reduced ? 1 : 0)
  const sheen = useSharedValue(-1)
  const breathe = useSharedValue(0)
  useEffect(() => {
    if (reduced) return
    rise.value = withDelay(180, withSpring(1, { damping: 13, stiffness: 120, mass: 1 }))
    sheen.value = withDelay(650, withTiming(1.4, { duration: 1300, easing: Easing.inOut(Easing.cubic) }))
  }, [reduced, rise, sheen])
  // loops only while the screen is focused: tabs stay mounted behind other screens
  useFocusEffect(
    useCallback(() => {
      if (reduced) return
      breathe.set(0) // withRepeat rewinds to where it started
      breathe.set(withRepeat(withSequence(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 3200, easing: Easing.inOut(Easing.sin) })), -1, false))
      return () => cancelAnimation(breathe)
    }, [reduced, breathe]),
  )
  const arabic = useAnimatedStyle(() => ({ opacity: rise.value, transform: [{ translateY: (1 - rise.value) * 22 }, { scale: 0.82 + rise.value * 0.18 }] }))
  const sheenStyle = useAnimatedStyle(() => ({ transform: [{ translateX: sheen.value * 320 }, { skewX: '-20deg' }] }))
  const orb = useAnimatedStyle(() => ({ opacity: 0.6 + breathe.value * 0.4, transform: [{ scale: 0.92 + breathe.value * 0.14 }] }))
  return (
    <Animated.View entering={enter(0)} style={{ paddingHorizontal: gutter }}>
      <PressableScale scaleTo={0.985} onPress={() => router.push({ pathname: '/names/[slug]', params: { slug: a.slug } })} accessibilityLabel={`${t({ en: 'Name of the day', bn: 'আজকের নাম', ar: 'اسم اليوم' })}: ${a.tl}`} style={{ borderRadius: radius.xxl, overflow: 'hidden', borderCurve: 'continuous', marginTop: space.sm }}>
        <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <GirihPattern color="#f6dc90" opacity={0.15} size={90} />
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: '50%', marginLeft: -150, top: -30 }, orb]}>
          <Glow color="#f6dc90" size={300} opacity={0.3} />
        </Animated.View>
        <View style={{ padding: space.xl, alignItems: 'center', gap: 2 }}>
          <Animated.View entering={FadeIn.delay(80)} style={{ marginBottom: space.md }}>
            <Txt variant="micro" weight="bold" color="#f6dc90" style={{ textTransform: 'uppercase', letterSpacing: 1.4 }}>
              {t({ en: 'Name of the day', bn: 'আজকের নাম', ar: 'اسم اليوم' })} · {n(a.n)}/{n(99)}
            </Txt>
          </Animated.View>
          <Animated.View style={arabic}>
            <DisplayArabic size={58} color="#fff7dc">
              {a.ar}
            </DisplayArabic>
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: -90, width: 70, overflow: 'hidden' }, sheenStyle]}>
              <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
            </Animated.View>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(420).springify().damping(22)} style={{ alignItems: 'center', gap: 2 }}>
            <Txt variant="subheading" weight="bold" color="#ffffff">
              {lang === 'bn' ? a.tlBn : a.tl}
            </Txt>
            <Txt variant="callout" color="rgba(255,255,255,0.8)" center>
              {lang === 'bn' ? a.bn : a.en}
            </Txt>
          </Animated.View>
        </View>
      </PressableScale>
    </Animated.View>
  )
}
