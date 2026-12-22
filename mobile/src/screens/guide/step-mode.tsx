/**
 * One step per page, large, for a phone that is propped up or held in one hand: swipe or use the wide button at the
 * bottom. The screen stays awake. Works for the guides (their ticks are the same as in the article) and for the
 * salah and wudu lessons.
 */
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Platform, ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native'
import { router } from 'expo-router'
import { useKeepAwake } from 'expo-keep-awake'
import { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { recitationById, salahSteps } from '@shared/data/learn/salah'
import { wuduSteps } from '@shared/data/learn/wudu'
import { Button, IconButton, ScreenStatusBar, StateView, Txt } from '@/components/ui'
import { ToastHost } from '@/features/audio/toast'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { DifferNote, SourceLine } from '../learn/kit'
import { WuduArt } from '../learn/wudu'
import { Pill } from '../more/kit'
import { careNotes, GuideBlock, sideNotes } from './blocks'
import { Copy, Say, Sources, type L } from './copy'
import { guideBySlug, stepRun } from './model'
import { DuaBlock, QuranPassages, Words } from './passages'
import { useGuideTicks } from './store'

interface Page {
  id: string
  title: L
  body: L
  /** part of the guide the step belongs to */
  part?: L
  check?: boolean
  before?: ReactNode
  after?: ReactNode
}
interface Run { title: L; pages: Page[]; /** read after the last step */ notes?: ReactNode }

function guideRun(slug: string): Run | null {
  const g = guideBySlug(slug)
  const run = stepRun(slug)
  if (!g || !run) return null
  const notes = run.sections.flatMap((s) => sideNotes(s).map((b, i) => <GuideBlock key={`${s.id}-${i}`} b={b} slug={slug} />))
  return {
    title: g.name,
    notes: notes.length ? notes : undefined,
    pages: run.steps.map(({ step: s, section, check, first }) => ({
      id: s.id,
      title: s.title,
      body: s.body,
      part: run.sections.length > 1 ? section.title : undefined,
      check,
      after: (
        <>
          <Sources refs={s.refs} basis={s.basis} />
          {first ? careNotes(section).map((b, i) => <GuideBlock key={i} b={b} slug={slug} />) : null}
          {s.duas?.map((id) => <DuaBlock key={id} id={id} big />)}
          {s.quran ? <QuranPassages refs={s.quran} /> : null}
        </>
      ),
    })),
  }
}

const salahRun = (): Run => ({
  title: { en: 'Learn salah', bn: 'নামাজ শিক্ষা', ar: 'تعلّم الصلاة' },
  pages: salahSteps.map((s) => {
    const said = (s.recite ?? []).flatMap((id) => recitationById(id) ?? [])
    const duas = [...new Set([...said.flatMap((r) => r.dua ?? []), ...(s.dua ?? [])])]
    return {
      id: s.id,
      title: s.title,
      body: s.body,
      after: (
        <>
          {said.map((r) => (
            <Words key={r.id} title={r.title} ar={r.ar} say={r.tl} sayBn={r.bn} meaning={r.meaning} note={r.times} big />
          ))}
          {s.quran?.length ? <QuranPassages refs={s.quran} /> : null}
          <SourceLine hadith={said.flatMap((r) => r.hadith ?? [])} dua={duas} />
          {s.note ? <Differs v={s.note} /> : null}
        </>
      ),
    }
  }),
})

const wuduRun = (): Run => ({
  title: { en: 'Wudu', bn: 'অজুর নিয়ম', ar: 'الوضوء' },
  pages: wuduSteps.map((s) => ({
    id: s.id,
    title: s.title,
    body: s.body,
    before: <WuduHead id={s.id} kind={s.kind} times={s.times} />,
    after: (
      <>
        {s.tip ? <Differs v={s.tip} /> : null}
        {s.id === 'dua' ? <DuaBlock id="dua-after-wudu" big /> : null}
      </>
    ),
  })),
})

function Differs({ v }: { v: L }) {
  const { t } = useI18n()
  return <DifferNote>{t(v)}</DifferNote>
}

function WuduHead({ id, kind, times }: { id: (typeof wuduSteps)[number]['id']; kind: 'fard' | 'sunnah'; times?: number }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
      <View style={{ width: 132, height: 132, borderRadius: radius.xxl, borderCurve: 'continuous', backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
        <WuduArt id={id} size={108} />
      </View>
      <View style={{ gap: space.sm }}>
        <Pill label={kind === 'fard' ? t({ en: 'Fard', bn: 'ফরজ', ar: 'فرض' }) : t({ en: 'Sunnah', bn: 'সুন্নত', ar: 'سنة' })} tone={kind === 'fard' ? 'primary' : 'accent'} />
        {times ? <Pill label={t({ en: `${times} times`, bn: `${n(times)} বার`, ar: `${n(times)} مرات` })} tone="gold" /> : null}
      </View>
    </View>
  )
}

const LESSONS: Record<string, () => Run> = { 'learn-salah': salahRun, 'learn-wudu': wuduRun }

const close = () => (router.canGoBack() ? router.back() : router.replace('/guide'))

export function StepMode({ of, at }: { of: string; at?: string }) {
  const { t } = useI18n()
  const run = useMemo(() => (LESSONS[of] ? LESSONS[of]() : guideRun(of)), [of])
  if (!run) return <StateView icon="search" title={t({ en: 'There are no steps here', bn: 'এখানে কোনো ধাপ নেই', ar: 'لا توجد خطوات هنا' })} action={t({ en: 'All guides', bn: 'সব গাইড', ar: 'كل الأدلة' })} onAction={() => router.replace('/guide')} />
  return <Pager key={of} run={run} slug={of} at={at} />
}

function Pager({ run, slug, at }: { run: Run; slug: string; at?: string }) {
  useKeepAwake()
  const { c } = useTheme()
  const { t, n } = useI18n()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const reduced = useReducedMotion()
  const view = useRef<ScrollViewInstance>(null)
  const total = run.pages.length
  const [index, setIndex] = useState(() => {
    if (at) return Math.max(0, run.pages.findIndex((p) => p.id === at))
    const own = useGuideTicks.getState().ticks[slug] ?? {}
    return Math.max(0, run.pages.findIndex((p) => p.check && !own[p.id]))
  })
  const now = useRef(index)
  const page = run.pages[index]
  const ticked = useGuideTicks((s) => !!page && !!s.ticks[slug]?.[page.id])

  // rotation, split view, first layout: stay on the same page
  useEffect(() => {
    const id = requestAnimationFrame(() => view.current?.scrollTo({ x: now.current * width, animated: false }))
    return () => cancelAnimationFrame(id)
  }, [width])

  const land = (i: number) => {
    if (i === now.current || i < 0 || i > total) return
    now.current = i
    setIndex(i)
    haptic.select()
    const p = run.pages[i]
    AccessibilityInfo.announceForAccessibility(p ? `${n(i + 1)} / ${n(total)}. ${t(p.title)}` : t(DONE))
  }
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (e.nativeEvent.layoutMeasurement.width === width) land(Math.round(e.nativeEvent.contentOffset.x / width))
  }
  const go = (i: number) => view.current?.scrollTo({ x: Math.max(0, Math.min(total, i)) * width, animated: !reduced })
  const forward = () => {
    if (!page) return close()
    if (page.check && !ticked) {
      haptic.firm()
      useGuideTicks.getState().toggle(slug, page.id)
    }
    go(index + 1)
  }

  const label = !page
    ? t({ en: 'Close', bn: 'বন্ধ করুন', ar: 'إغلاق' })
    : page.check && !ticked
      ? t({ en: 'Done, next step', bn: 'হয়েছে, পরের ধাপ', ar: 'تم، الخطوة التالية' })
      : index === total - 1
        ? t({ en: 'Finish', bn: 'শেষ করুন', ar: 'إنهاء' })
        : t({ en: 'Next step', bn: 'পরের ধাপ', ar: 'الخطوة التالية' })

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScreenStatusBar over="page" />
      <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: gutter, paddingBottom: space.md, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconButton icon="close" size={40} iconSize={15} label={t({ en: 'Close', bn: 'বন্ধ করুন', ar: 'إغلاق' })} onPress={close} />
          <Say v={run.title} variant="callout" weight="bold" center numberOfLines={1} style={{ flex: 1 }} />
          <Txt variant="callout" weight="bold" tone="muted" center maxFontSizeMultiplier={1.3} style={{ minWidth: 40, fontVariant: ['tabular-nums'] }} accessibilityLabel={`${n(Math.min(index + 1, total))} / ${n(total)}`}>
            {n(Math.min(index + 1, total))}/{n(total)}
          </Txt>
        </View>
        <Segments slug={slug} pages={run.pages} index={index} />
      </View>

      <ScrollView ref={view} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} contentOffset={{ x: index * width, y: 0 }} style={{ flex: 1 }}>
        {run.pages.map((p, i) => (
          <PageFrame key={p.id} width={width} live={Math.abs(i - index) <= 1} on={i === index}>
            <StepPage p={p} />
          </PageFrame>
        ))}
        <PageFrame width={width} live={index >= total - 1} on={index === total}>
          <Finish run={run} />
        </PageFrame>
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: Math.max(insets.bottom, space.lg), borderTopWidth: 1, borderTopColor: c.border }}>
        <IconButton icon="chevron.left" size={58} iconSize={18} disabled={index === 0} label={t({ en: 'Previous step', bn: 'আগের ধাপ', ar: 'الخطوة السابقة' })} haptics={false} onPress={() => go(index - 1)} />
        <Button size="lg" haptics={false} icon={page?.check && !ticked ? 'check' : undefined} label={label} onPress={forward} style={{ flex: 1, height: 58, paddingHorizontal: space.md }} />
      </View>
      <ToastHost />
    </View>
  )
}

/** `live`: only the page on screen and its neighbours hold content. */
function PageFrame({ width, live, on, children }: { width: number; live: boolean; on: boolean; children: ReactNode }) {
  return (
    <View style={{ width }} accessibilityElementsHidden={!on} importantForAccessibility={on ? 'auto' : 'no-hide-descendants'} aria-hidden={Platform.OS === 'web' ? !on : undefined}>
      {live ? (
        <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: space.lg, paddingBottom: space.xxxl, width: '100%', maxWidth: 680, alignSelf: 'center' }}>
          {children}
        </ScrollView>
      ) : null}
    </View>
  )
}

const StepPage = memo(function StepPage({ p }: { p: Page }) {
  return (
    <View style={{ gap: space.lg }}>
      {p.before}
      <View style={{ gap: space.sm }}>
        {p.part ? <Say v={p.part} variant="caption" weight="bold" tone="gold" /> : null}
        <Say v={p.title} display variant="hero" weight="semi" accessibilityRole="header" />
      </View>
      <Copy v={p.body} d={4} />
      {p.after}
    </View>
  )
})

const DONE: L = { en: 'That was the last step', bn: 'এটিই ছিল শেষ ধাপ', ar: 'كانت هذه آخر خطوة' }

function Finish({ run }: { run: Run }) {
  const { t } = useI18n()
  return (
    <View style={{ gap: space.xl }}>
      <Say v={DONE} display variant="hero" weight="semi" accessibilityRole="header" />
      {run.notes ? (
        <>
          <Txt variant="subheading" weight="bold" accessibilityRole="header">
            {t({ en: 'Good to know', bn: 'আরও জেনে রাখুন', ar: 'مما ينبغي معرفته' })}
          </Txt>
          {run.notes}
        </>
      ) : null}
    </View>
  )
}

/** One bar per step: filled when ticked, or when passed in lessons that have no ticks. */
function Segments({ slug, pages, index }: { slug: string; pages: Page[]; index: number }) {
  const { c } = useTheme()
  const own = useGuideTicks((s) => s.ticks[slug])
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 4 }}>
      {pages.map((p, i) => (
        <View key={p.id} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i === index ? c.gold : (p.check ? own?.[p.id] : i < index) ? c.primary : c.secondary }} />
      ))}
    </View>
  )
}
