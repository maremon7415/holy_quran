/** A guide or a prophet's story: hero, sticky contents, sections with their sources, questions, what to read next. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import { FlashList } from '@shopify/flash-list'
import { useStore, type StoreApi } from 'zustand'
import { progressOf } from '@shared/lib/guide/progress'
import { twin } from '@shared/lib/guide/links'
import { GirihPattern, Glyph, Icon, IconButton, PressableScale, StateView, Txt, type IconName } from '@/components/ui'
import { ToastHost } from '@/features/audio/toast'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'
import { ArabicText, DisplayArabic, Glow, StickyBar, enter, shareText, useStickyOffset } from '../more/kit'
import { Arch } from './arch'
import { Group, GuideNote, LinkRow, QuietButton } from './bits'
import { EventRow, GuideBlock, StepRow } from './blocks'
import { Copy, Say } from './copy'
import { articleOf, FAQ, rowIndexOf, rowKey, rowsOf, stepRun, type Article, type Kind, type Row } from './model'
import { openArticle, openSteps } from './nav'
import { JumpRail, useContents, type Here, type Stop } from './rail'
import { StepModeButton } from './step-button'
import { useGuidePlaces, useGuideTicks } from './store'
import { Progress } from './ticks'

/** the sticky contents bar, measured: 36 chip + the bar's own padding */
const BAR = 68

export function GuideScreen({ kind, slug, at }: { kind: Kind; slug: string; at?: string }) {
  const { t } = useI18n()
  const a = useMemo(() => articleOf(kind, slug), [kind, slug])
  if (!a) return <StateView icon="search" title={t({ en: 'This guide could not be found', bn: 'গাইডটি পাওয়া যায়নি', ar: 'لم يُعثر على هذا الدليل' })} action={t({ en: 'All guides', bn: 'সব গাইড', ar: 'كل الأدلة' })} onAction={() => router.replace('/guide')} />
  return <ArticleView key={`${kind}-${slug}`} a={a} at={at} />
}

function HeaderTitle({ a, here }: { a: Article; here: StoreApi<Here> }) {
  const { t, lang } = useI18n()
  const past = useStore(here, (s) => s.past)
  const name = t(a.name)
  const url = `https://noorquran.io${twin(lang === 'bn' ? 'bn' : 'en', a.path)}`
  return (
    <Stack.Screen
      options={{
        title: past ? name : '',
        headerRight: () => <IconButton icon="share" tone="clear" size={36} iconSize={19} label={t({ en: `Share ${name}`, bn: `${name} শেয়ার করুন`, ar: `مشاركة ${name}` })} onPress={() => shareText(`${name}\n\n${t(a.lead)}\n\n${url}`)} />,
      }}
    />
  )
}

function ArticleView({ a, at }: { a: Article; at?: string }) {
  const { t } = useI18n()
  const visit = useGuidePlaces((s) => s.visit)
  const rows = useMemo(() => rowsOf(a), [a])
  const stops = useMemo<Stop[]>(() => rows.flatMap((r, index) => (r.k === 'section' ? [{ id: r.id, label: r.title, index }] : [])), [rows])
  const railAt = rows.findIndex((r) => r.k === 'rail')
  const { list, here, jump, scroll } = useContents<Row>(stops, railAt < 0 ? 0 : BAR, (id) => id && visit({ kind: a.kind, slug: a.slug, section: id }))
  const offset = useStickyOffset()

  useEffect(() => {
    // opening a guide counts as reading it; keep the section from last time until the reader scrolls
    const before = useGuidePlaces.getState().places.find((p) => p.kind === a.kind && p.slug === a.slug)
    visit({ kind: a.kind, slug: a.slug, section: before?.section })
  }, [a, visit])

  const start = at ? rowIndexOf(rows, at) : -1
  const started = useRef(false)
  const onLoad = () => {
    if (started.current || start < 0) return
    started.current = true
    jump(start, { settle: true })
  }

  const toTick = (id: string) => {
    const i = rowIndexOf(rows, id)
    if (i >= 0) jump(i)
  }

  return (
    <>
      <HeaderTitle a={a} here={here} />
      <FlashList
        ref={list}
        data={rows}
        keyExtractor={rowKey}
        getItemType={(r) => (r.k === 'block' ? r.b.t : r.k)}
        stickyHeaderIndices={railAt < 0 ? undefined : [railAt]}
        stickyHeaderConfig={{ offset, useNativeDriver: true }}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
        onLoad={onLoad}
        {...scroll}
        renderItem={({ item: r }) => {
          switch (r.k) {
            case 'hero':
              return <Hero a={a} />
            case 'rail':
              return (
                <StickyBar>
                  <JumpRail stops={stops} here={here} onJump={(s) => jump(s.index, { stop: s.id })} />
                </StickyBar>
              )
            case 'progress':
              return <Progress slug={a.slug} items={a.ticks} onNext={toTick} />
            case 'section':
              return (
                <View style={{ paddingHorizontal: gutter, paddingTop: space.xxxl, paddingBottom: space.lg, gap: space.md }}>
                  <Say v={r.title} display variant="title" weight="semi" accessibilityRole="header" />
                  {r.steps ? <QuietButton glyph="steps" label={t({ en: 'One step at a time', bn: 'একটি করে ধাপ দেখুন', ar: 'خطوة بخطوة' })} onPress={() => openSteps(a.slug, r.steps)} /> : null}
                </View>
              )
            case 'step':
              return (
                <Pad last={r.last}>
                  <StepRow s={r.s} n={r.n} slug={a.slug} check={r.check} last={r.last} />
                </Pad>
              )
            case 'event':
              return (
                <Pad last={r.last}>
                  <EventRow e={r.e} last={r.last} />
                </Pad>
              )
            case 'block':
              return (
                <Pad last key={r.id}>
                  <GuideBlock b={r.b} slug={a.slug} />
                </Pad>
              )
            case 'faq':
              return <Faq key={r.i} q={a.faqs[r.i].q} a={a.faqs[r.i].a} first={r.i === 0} />
            case 'note':
              return <GuideNote />
            case 'next':
              return <Next a={a} />
          }
        }}
      />
      <ToastHost />
    </>
  )
}

const Pad = ({ children, last }: { children: ReactNode; last: boolean }) => <View style={{ paddingHorizontal: gutter, paddingBottom: last ? space.xxl : 0 }}>{children}</View>

function Hero({ a }: { a: Article }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const run = useMemo(() => (a.kind === 'guide' ? stepRun(a.slug) : null), [a])
  const ticks = useGuideTicks((s) => s.ticks)
  const ids = a.ticks.map((x) => x.id)
  const p = progressOf(ticks, a.slug, ids)
  // the button resumes a started checklist at its next open step
  const at = run?.steps.find((s) => s.check && !ticks[a.slug]?.[s.id])?.id
  const m = a.minutes ?? 0
  return (
    <Animated.View entering={enter(0)} style={{ marginHorizontal: gutter, marginTop: space.sm, borderRadius: radius.xxl, overflow: 'hidden', borderCurve: 'continuous' }}>
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <GirihPattern color="#f6dc90" opacity={0.12} size={92} />
      <Glow color="#f6dc90" size={240} opacity={0.26} style={{ right: -70, top: -90 }} />
      <View style={{ padding: space.xl, gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: space.xs }}>
            <Say v={a.eyebrow} variant="caption" weight="bold" color="#f6dc90" />
            <Say v={a.name} display variant="hero" weight="bold" color="#ffffff" accessibilityRole="header" />
          </View>
          {a.arabic ? null : (
            <Arch width={64} onHero>
              <Icon name={a.icon as IconName} size={36} />
            </Arch>
          )}
        </View>
        {a.arabic ? (
          <View accessible accessibilityLabel={`${a.arabic} ${a.greeting ?? ''}`} accessibilityLanguage="ar" style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: space.md, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <DisplayArabic size={48} color="#f6dc90" center={false}>
              {a.arabic}
            </DisplayArabic>
            <ArabicText size={18} color="rgba(255,255,255,0.86)">
              {a.greeting}
            </ArabicText>
          </View>
        ) : null}
        {a.aside && t(a.aside) ? <Say v={a.aside} variant="caption" color="rgba(255,255,255,0.8)" /> : null}
        <Copy v={a.lead} color="rgba(255,255,255,0.92)" />
        {m ? (
          <Txt variant="caption" color="rgba(255,255,255,0.76)">
            {t({ en: `About ${m} min to read, with the source of every step`, bn: `পড়তে প্রায় ${n(m)} মিনিট, প্রতিটি ধাপের সূত্রসহ`, ar: `قراءة ${n(m)} دقائق تقريبًا، مع مصدر كل خطوة` })}
          </Txt>
        ) : null}
        {run ? <StepModeButton of={a.slug} at={at} label={p.done > 0 && at ? t({ en: 'Continue the steps', bn: 'ধাপগুলো চালিয়ে যান', ar: 'تابع الخطوات' }) : undefined} /> : null}
      </View>
    </Animated.View>
  )
}

function Faq({ q, a, first }: { q: Article['faqs'][number]['q']; a: Article['faqs'][number]['a']; first: boolean }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const turn = useSharedValue(0)
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }))
  return (
    <View style={{ marginHorizontal: gutter, borderTopWidth: first ? 0 : 1, borderTopColor: c.border }}>
      <PressableScale
        haptics="select"
        scaleTo={0.99}
        accessibilityState={{ expanded: open }}
        accessibilityLabel={t(q)}
        accessibilityHint={t(FAQ)}
        onPress={() => {
          setOpen(!open)
          turn.set(withSpring(open ? 0 : 1, spring.snappy))
        }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.md }}>
        <Copy v={q} weight="bold" style={{ flex: 1 }} />
        <Animated.View style={chevron}>
          <Glyph name="chevron.down" size={14} color={c.mutedForeground} weight="semibold" />
        </Animated.View>
      </PressableScale>
      {open ? (
        <Animated.View entering={FadeIn.duration(180)} style={{ paddingBottom: space.lg }}>
          <Copy v={a} d={-1} />
        </Animated.View>
      ) : null}
    </View>
  )
}

function Next({ a }: { a: Article }) {
  const { t } = useI18n()
  const around = a.prevNext ? [a.prevNext.next, a.prevNext.prev].flatMap((x, i) => (x ? [{ ...x, over: i ? { en: 'Before', bn: 'আগের', ar: 'السابق' } : { en: 'Next', bn: 'পরের', ar: 'التالي' } }] : [])) : a.next.map((x) => ({ ...x, over: undefined }))
  return (
    <View style={{ paddingTop: space.xxl, gap: space.md }}>
      <Txt variant="heading" script="display" weight="semi" accessibilityRole="header" style={{ paddingHorizontal: gutter }}>
        {t({ en: 'Read next', bn: 'এরপর পড়ুন', ar: 'اقرأ بعد ذلك' })}
      </Txt>
      <Group>
        {around.map((x, i) => (
          <LinkRow key={x.slug} first={i === 0} icon={x.icon} name={x.name} over={x.over} blurb={x.blurb} onPress={() => openArticle(x.kind, x.slug)} />
        ))}
      </Group>
    </View>
  )
}
