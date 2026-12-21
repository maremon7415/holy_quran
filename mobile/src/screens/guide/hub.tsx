/** The guide's front page: what you were reading, what matters today, then the chapters, each drawn after what it holds. */
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { progressOf, type GuideTicks } from '@shared/lib/guide/progress'
import { todayGuides } from '@shared/lib/guide/today'
import { addDays } from '@shared/lib/places/dates'
import { fmtHijri, hijriOf } from '@shared/lib/places/hijri'
import { useMoonShift } from '@shared/lib/worship/hooks'
import { Glyph, Icon, PressableScale, StateView, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { dateText } from '@/lib/format'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { AnimatedBar } from '../_shared/glass-controls'
import { DisplayArabic, FeatureHero, SearchField, StickyBar, enter, useStickyOffset } from '../more/kit'
import { Arch } from './arch'
import { Group, GuideNote, LinkRow } from './bits'
import { Copy, Say } from './copy'
import { articleOf, chapters, guideBySlug, prophets, search, searchIndex, tickables, type Chapter, type Guide } from './model'
import { openArticle, openWebPath } from './nav'
import { PROPHETS_TITLE } from './prophets'
import { JumpRail, useContents, type Stop } from './rail'
import { useGuidePlaces, useGuideTicks, type Place } from './store'
import { Ring } from './ticks'

type Row = { k: 'hero' } | { k: 'bar' } | { k: 'continue' } | { k: 'today' } | { k: 'chapter'; ch: Chapter } | { k: 'prophets' } | { k: 'note' } | { k: 'hit'; hit: ReturnType<typeof search>[number]; first: boolean; last: boolean } | { k: 'none' }

const ROWS: Row[] = [{ k: 'hero' }, { k: 'bar' }, { k: 'continue' }, { k: 'today' }, ...chapters.flatMap((ch): Row[] => (ch.prophets ? [{ k: 'chapter', ch }, { k: 'prophets' }] : [{ k: 'chapter', ch }])), { k: 'note' }]
const STOPS: Stop[] = ROWS.flatMap((r, index) => (r.k === 'chapter' ? [{ id: r.ch.id, label: r.ch.name, index }] : []))
const BAR = 124

export function GuideHub() {
  const { t, n } = useI18n()
  const offset = useStickyOffset()
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q.trim())
  const hits = useMemo(() => (dq ? search(dq) : []), [dq])
  const rows = useMemo<Row[]>(() => (dq ? [{ k: 'bar' }, ...(hits.length ? hits.map((hit, i): Row => ({ k: 'hit', hit, first: i === 0, last: i === hits.length - 1 })) : [{ k: 'none' } as Row])] : ROWS), [dq, hits])
  const { list, here, jump, scroll } = useContents<Row>(dq ? [] : STOPS, BAR)
  useEffect(() => {
    // ready before the first keystroke, but not while the screen is sliding in
    const id = setTimeout(searchIndex, 900)
    return () => clearTimeout(id)
  }, [])

  return (
    <>
      <Stack.Screen options={{ title: t({ en: 'Guide', bn: 'গাইড', ar: 'الدليل' }) }} />
      <FlashList
        ref={list}
        data={rows}
        keyExtractor={(r) => (r.k === 'chapter' ? r.ch.id : r.k === 'hit' ? `${r.hit.doc.kind}-${r.hit.doc.slug}` : r.k)}
        getItemType={(r) => (r.k === 'chapter' ? r.ch.layout : r.k)}
        stickyHeaderIndices={[dq ? 0 : 1]}
        stickyHeaderConfig={{ offset, useNativeDriver: true }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
        {...scroll}
        renderItem={({ item: r }) => {
          switch (r.k) {
            case 'hero':
              return (
                <FeatureHero
                  icon="lantern"
                  title={t({ en: 'How to live as a Muslim, step by step', bn: 'মুসলিম হিসেবে জীবন, ধাপে ধাপে', ar: 'كيف تعيش مسلمًا، خطوة بخطوة' })}
                  subtitle={t({
                    en: 'From the first Shahadah to the last prayer over us. Plain steps, and under each one the ayah or hadith it comes from.',
                    bn: 'প্রথম শাহাদাহ থেকে শেষ জানাজা পর্যন্ত। সহজ ধাপ, আর প্রতিটির নিচে তার আয়াত বা হাদিস।',
                    ar: 'من الشهادة الأولى إلى صلاة الجنازة. خطوات واضحة، وتحت كل خطوة آيتها أو حديثها.',
                  })}
                />
              )
            case 'bar':
              return (
                <StickyBar>
                  <SearchField bare value={q} onChangeText={setQ} placeholder={t({ en: 'Search the guide', bn: 'গাইডে খুঁজুন', ar: 'ابحث في الدليل' })} />
                  {dq ? null : <JumpRail stops={STOPS} here={here} onJump={(s) => jump(s.index, { stop: s.id })} />}
                </StickyBar>
              )
            case 'continue':
              return <Continue />
            case 'today':
              return <Today />
            case 'chapter':
              return <ChapterView ch={r.ch} />
            case 'prophets':
              return <ProphetThread />
            case 'note':
              return <GuideNote />
            case 'hit':
              return <HitRow r={r} />
            case 'none':
              return (
                <StateView
                  icon="search"
                  title={t({ en: 'Nothing in the guide for that yet', bn: 'গাইডে এটি এখনো নেই', ar: 'لا يوجد هذا في الدليل بعد' })}
                  body={t({ en: 'Try one simple word, or look in the rulings.', bn: 'একটি সহজ শব্দ দিয়ে দেখুন, অথবা মাসায়েলে দেখুন।', ar: 'جرّب كلمة واحدة بسيطة، أو ابحث في المسائل.' })}
                  action={t({ en: 'Open masayel', bn: 'মাসায়েল খুলুন', ar: 'افتح المسائل' })}
                  onAction={() => router.push('/masayel')}
                />
              )
          }
        }}
      />
      {/* spoken when the results change */}
      <Txt accessibilityLiveRegion="polite" style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}>
        {dq ? t({ en: `${hits.length} results`, bn: `${n(hits.length)}টি ফলাফল`, ar: `${n(hits.length)} نتائج` }) : ''}
      </Txt>
    </>
  )
}

function HitRow({ r }: { r: Extract<Row, { k: 'hit' }> }) {
  const { c } = useTheme()
  const { doc, part } = r.hit
  const curve = { borderCurve: 'continuous', borderTopLeftRadius: r.first ? radius.xl : 0, borderTopRightRadius: r.first ? radius.xl : 0, borderBottomLeftRadius: r.last ? radius.xl : 0, borderBottomRightRadius: r.last ? radius.xl : 0 } as const
  return (
    <View style={[{ marginHorizontal: gutter, backgroundColor: c.card, borderColor: c.border, borderLeftWidth: 1, borderRightWidth: 1, borderTopWidth: r.first ? 1 : 0, borderBottomWidth: r.last ? 1 : 0 }, curve]}>
      <LinkRow first={r.first} icon={doc.icon} name={doc.name} blurb={part ? part.title : doc.blurb} onPress={() => (doc.slug.startsWith('/') ? openWebPath(doc.slug) : openArticle(doc.kind, doc.slug, part?.id))} />
    </View>
  )
}

function Heading({ children, sub }: { children: string; sub?: string }) {
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.xxl, paddingBottom: space.md }}>
      <Txt variant="heading" script="display" weight="semi" accessibilityRole="header">
        {children}
      </Txt>
      {sub ? (
        <Txt variant="caption" tone="muted">
          {sub}
        </Txt>
      ) : null}
    </View>
  )
}

/** The last guide that is not finished, with the part it was left at. */
function unfinished(places: Place[], ticks: GuideTicks) {
  for (const p of places) {
    const a = articleOf(p.kind, p.slug)
    if (!a) continue
    const at = a.sections.findIndex((s) => s.id === p.section)
    const pr = progressOf(ticks, a.slug, a.ticks.map((x) => x.id))
    if (pr.total ? pr.done === pr.total : at === a.sections.length - 1 || p.section === 'faq') continue
    // a checklist resumes at its next open step once it has been started
    const next = pr.done ? a.ticks.find((x) => x.id === pr.next) : undefined
    if (!next && at < 0) continue
    return { a, to: next?.id ?? p.section, line: next?.label ?? a.sections[at].title, part: pr.done ? pr.done / pr.total : (at + 1) / a.sections.length, count: pr.done ? [pr.done, pr.total] : null }
  }
  return null
}

function Continue() {
  const { t, n } = useI18n()
  const { c } = useTheme()
  const places = useGuidePlaces((s) => s.places)
  const ticks = useGuideTicks((s) => s.ticks)
  const open = unfinished(places, ticks)
  if (!open) return null
  const { a } = open
  return (
    <Animated.View entering={enter(1)} style={{ paddingHorizontal: gutter, paddingTop: space.lg }}>
      <PressableScale scaleTo={0.985} onPress={() => openArticle(a.kind, a.slug, open.to)} accessibilityLabel={`${t({ en: 'Continue', bn: 'চালিয়ে যান', ar: 'تابع' })}: ${t(a.name)}. ${t(open.line)}`} style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.goldSoft, padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name={a.icon as IconName} size={40} />
          <View style={{ flex: 1 }}>
            <Txt variant="caption" weight="bold" tone="gold">
              {t({ en: 'Continue where you left off', bn: 'যেখানে থেমেছিলেন', ar: 'تابع من حيث توقفت' })}
            </Txt>
            <Say v={a.name} variant="subheading" weight="bold" />
            <Say v={open.line} variant="caption" tone="muted" numberOfLines={1} />
          </View>
          {open.count ? (
            <Txt variant="callout" weight="bold" tone="gold">
              {`${n(open.count[0])}/${n(open.count[1])}`}
            </Txt>
          ) : (
            <Glyph name="chevron.right" size={13} color={c.gold} weight="bold" />
          )}
        </View>
        <AnimatedBar value={open.part} height={4} color={c.gold} track={c.background} />
      </PressableScale>
    </Animated.View>
  )
}

function Today() {
  const { t, lang } = useI18n()
  // countries that sight their own moon are usually a day behind Saudi Arabia
  const shift = useMoonShift()
  const now = useNow(60_000)
  const d = new Date(now)
  const hijri = hijriOf(addDays({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }, -shift))
  const picks = todayGuides({ weekday: d.getDay(), hour: d.getHours(), hijri }).flatMap((p) => {
    const g = guideBySlug(p.slug)
    return g ? [{ g, why: p.why }] : []
  })
  if (!picks.length) return null
  return (
    <View>
      <Heading sub={`${dateText(d, lang, { weekday: 'long' })}${lang === 'ar' ? '،' : ','} ${fmtHijri(hijri, lang)}`}>{t({ en: 'Today', bn: 'আজ', ar: 'اليوم' })}</Heading>
      <Group>
        {picks.map(({ g, why }, i) => (
          <LinkRow key={g.slug} first={i === 0} icon={g.icon} over={why} name={g.name} onPress={() => openArticle('guide', g.slug)} />
        ))}
      </Group>
    </View>
  )
}

function ChapterView({ ch }: { ch: Chapter }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <View style={{ paddingTop: space.xxxl + space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingHorizontal: gutter, paddingBottom: space.lg }}>
        <Arch width={52}>
          <Icon name={ch.icon as IconName} size={28} />
        </Arch>
        <View style={{ flex: 1 }}>
          <Say v={ch.name} display variant="title" weight="semi" accessibilityRole="header" />
          <Say v={ch.blurb} variant="caption" tone="muted" />
        </View>
      </View>
      {ch.layout === 'lead' ? <Lead guides={ch.guides} /> : ch.layout === 'journey' ? <Journey guides={ch.guides} /> : ch.layout === 'tiles' ? <Tiles guides={ch.guides} /> : <Rows guides={ch.guides} />}
      {ch.tools.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: gutter, paddingTop: space.md }}>
          {ch.tools.map((x) => (
            <PressableScale key={x.href} accessibilityRole="link" accessibilityLabel={t(x.label)} onPress={() => openWebPath(x.href)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingStart: space.md, paddingEnd: space.lg, borderRadius: radius.pill, backgroundColor: c.accent }}>
              <Icon name={x.icon as IconName} size={22} />
              <Say v={x.label} variant="caption" weight="bold" tone="accent" />
            </PressableScale>
          ))}
        </View>
      ) : null}
    </View>
  )
}

function Rows({ guides }: { guides: Guide[] }) {
  return (
    <Group>
      {guides.map((g, i) => (
        <LinkRow key={g.slug} first={i === 0} icon={g.icon} name={g.name} blurb={g.blurb} onPress={() => openArticle('guide', g.slug)} />
      ))}
    </Group>
  )
}

/** The first guide of the book, opened up; the rest of its chapter below. */
function Lead({ guides: [g, ...rest] }: { guides: Guide[] }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <View style={{ gap: space.md }}>
      <PressableScale scaleTo={0.985} onPress={() => openArticle('guide', g.slug)} accessibilityLabel={`${t(g.name)}. ${t(g.blurb)}`} style={{ marginHorizontal: gutter, padding: space.xl, borderRadius: radius.xxl, borderCurve: 'continuous', backgroundColor: c.primary, gap: space.sm }}>
        <Say v={g.name} display variant="title" weight="bold" tone="onPrimary" />
        <Copy v={g.summary} d={-1} tone="onPrimary" numberOfLines={5} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.xs }}>
          <Txt variant="callout" weight="bold" tone="onPrimary">
            {t({ en: 'Start here', bn: 'এখান থেকে শুরু করুন', ar: 'ابدأ من هنا' })}
          </Txt>
          <Glyph name="arrow.right" size={14} color={c.primaryForeground} weight="bold" />
        </View>
      </PressableScale>
      {rest.length ? <Rows guides={rest} /> : null}
    </View>
  )
}

/** Guides with checklists, in the order they are done, each with its own progress. */
function Journey({ guides }: { guides: Guide[] }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const ticks = useGuideTicks((s) => s.ticks)
  return (
    <View style={{ paddingHorizontal: gutter }}>
      {guides.map((g, i) => {
        const p = progressOf(ticks, g.slug, tickables(g).map((x) => x.id))
        return (
          <PressableScale key={g.slug} scaleTo={0.985} onPress={() => openArticle('guide', g.slug)} accessibilityLabel={`${t(g.name)}. ${t(g.blurb)}${p.total ? `. ${n(p.done)}/${n(p.total)}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 84 }}>
            <View style={{ alignSelf: 'stretch', width: 56, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: 2, top: i === 0 ? '50%' : 0, bottom: i === guides.length - 1 ? '50%' : 0, backgroundColor: c.gold, opacity: 0.45 }} />
              <Ring value={p.total ? p.done / p.total : 0} size={54}>
                <Icon name={g.icon as IconName} size={28} />
              </Ring>
            </View>
            <View style={{ flex: 1, paddingVertical: space.sm }}>
              <Say v={g.name} variant="subheading" weight="bold" />
              <Say v={g.blurb} variant="caption" tone="muted" />
            </View>
            {p.total ? (
              <Txt variant="caption" weight="bold" tone={p.done ? 'primary' : 'muted'}>
                {n(p.done)}/{n(p.total)}
              </Txt>
            ) : null}
            <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
          </PressableScale>
        )
      })}
    </View>
  )
}

/** Many short names: two columns, so the whole chapter can be taken in at a glance. */
function Tiles({ guides }: { guides: Guide[] }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const pairs = Array.from({ length: Math.ceil(guides.length / 2) }, (_, i) => guides.slice(i * 2, i * 2 + 2))
  return (
    <View style={{ paddingHorizontal: gutter, gap: space.sm + 2 }}>
      {pairs.map((pair) => (
        <View key={pair[0].slug} style={{ flexDirection: 'row', gap: space.sm + 2 }}>
          {pair.map((g) => (
            <PressableScale key={g.slug} scaleTo={0.97} onPress={() => openArticle('guide', g.slug)} accessibilityLabel={`${t(g.name)}. ${t(g.blurb)}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 68, padding: space.md, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
              <Icon name={g.icon as IconName} size={30} />
              <Say v={g.name} variant="callout" weight="bold" numberOfLines={3} style={{ flex: 1 }} />
            </PressableScale>
          ))}
          {pair.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
    </View>
  )
}

/** The chain of prophets, on one thread. */
function ProphetThread() {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const title = lang === 'bn' ? n(PROPHETS_TITLE.bn) : t(PROPHETS_TITLE)
  return (
    <View style={{ paddingTop: space.lg }}>
      <PressableScale haptics="select" onPress={() => router.push('/guide/prophets')} accessibilityLabel={title} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingHorizontal: gutter }}>
        <Txt variant="subheading" weight="bold" style={{ flex: 1 }}>
          {title}
        </Txt>
        <Txt variant="caption" weight="bold" tone="primary">
          {t({ en: 'All', bn: 'সব', ar: 'الكل' })}
        </Txt>
        <Glyph name="chevron.right" size={12} color={c.primary} weight="bold" />
      </PressableScale>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter - space.sm, paddingTop: space.sm }}>
        {prophets.map((p) => (
          <PressableScale key={p.slug} scaleTo={0.95} onPress={() => openArticle('prophet', p.slug)} accessibilityLabel={t(p.name)} style={{ width: 96, alignItems: 'center' }}>
            <View style={{ alignSelf: 'stretch', height: 14, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', left: 0, right: 0, height: 1.5, backgroundColor: c.gold, opacity: 0.4 }} />
              <View style={{ width: 11, height: 11, borderWidth: 1.5, borderColor: c.gold, backgroundColor: c.background, transform: [{ rotate: '45deg' }] }} />
            </View>
            <DisplayArabic size={24}>{p.name.ar}</DisplayArabic>
            <Say v={p.name} variant="caption" tone="muted" center numberOfLines={1} />
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  )
}
