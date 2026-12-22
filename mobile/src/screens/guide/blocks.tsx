/** One renderer per block type of the guide (data/guide/types.ts), mirroring components/guide/blocks.tsx on the web. */
import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { Block, Section, Step } from '@shared/data/guide/types'
import { blockTicks } from '@shared/lib/guide'
import { Glyph, Icon, PressableScale, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { Copy, Say, Sources, type L } from './copy'
import { openWebPath } from './nav'
import { DuaBlock, QuranPassages } from './passages'
import { CheckRow, StepDot } from './ticks'

type Of<K extends Block['t']> = Extract<Block, { t: K }>

function Diamond({ size = 7 }: { size?: number }) {
  const { c } = useTheme()
  return <View style={{ width: size, height: size, backgroundColor: c.gold, transform: [{ rotate: '45deg' }] }} />
}

/** The thread that joins steps or events; rows sit flush, so it runs through. */
const Thread = ({ x, top, color }: { x: number; top: number; color: string }) => <View pointerEvents="none" style={{ position: 'absolute', start: x, top, bottom: 0, width: 2, backgroundColor: color }} />

export function StepRow({ s, n, slug, check, last }: { s: Step; n: number; slug: string; check?: boolean; last: boolean }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', gap: space.md + 2 }}>
      {!last ? <Thread x={19} top={44} color={c.border} /> : null}
      <StepDot slug={slug} id={s.id} n={n} title={s.title} check={check} />
      <View style={{ flex: 1, paddingTop: 7, paddingBottom: last ? 0 : space.xxl + 2 }}>
        <Say v={s.title} variant="subheading" weight="bold" accessibilityRole="header" />
        <Copy v={s.body} style={{ marginTop: space.xs + 2 }} />
        <Sources refs={s.refs} basis={s.basis} style={{ marginTop: space.xs }} />
        {s.duas?.map((id) => (
          <View key={id} style={{ marginTop: space.lg }}>
            <DuaBlock id={id} />
          </View>
        ))}
        {s.quran ? (
          <View style={{ marginTop: space.lg }}>
            <QuranPassages refs={s.quran} />
          </View>
        ) : null}
      </View>
    </View>
  )
}

export function EventRow({ e, last }: { e: Of<'timeline'>['items'][number]; last: boolean }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', gap: space.lg }}>
      {!last ? <Thread x={5} top={18} color={c.border} /> : null}
      <View style={{ width: 12, alignItems: 'center', paddingTop: 5 }}>
        <Diamond size={10} />
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : space.xxl + 2 }}>
        <Say v={e.when} variant="caption" weight="bold" tone="gold" />
        <Say v={e.title} display variant="heading" weight="semi" accessibilityRole="header" style={{ marginTop: 2 }} />
        <Copy v={e.body} style={{ marginTop: space.xs }} />
        <Sources refs={e.refs} basis={e.basis} style={{ marginTop: space.xs }} />
      </View>
    </View>
  )
}

function List({ b }: { b: Of<'list'> }) {
  const { c } = useTheme()
  const mark = b.style === 'do' ? ({ glyph: 'check', color: c.primary, tone: 'primary' } as const) : b.style === 'dont' ? ({ glyph: 'close', color: c.destructive, tone: 'danger' } as const) : null
  const label: L | undefined = b.label ?? (b.style === 'do' ? { en: 'Do', bn: 'করণীয়', ar: 'افعل' } : b.style === 'dont' ? { en: 'Avoid', bn: 'বর্জনীয়', ar: 'تجنّب' } : undefined)
  return (
    <View>
      {label ? <Say v={label} variant="callout" weight="bold" tone={mark?.tone ?? 'fg'} accessibilityRole="header" style={{ marginBottom: space.xs }} /> : null}
      {b.items.map((x, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space.md, paddingVertical: space.sm + 2, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
          <View style={{ width: 18, paddingTop: mark ? 6 : 10, alignItems: 'center' }}>{mark ? <Glyph name={mark.glyph} size={14} color={mark.color} weight="bold" /> : <Diamond />}</View>
          <View style={{ flex: 1 }}>
            <Copy v={x.text} d={-1} />
            <Sources refs={x.refs} basis={x.basis} />
          </View>
        </View>
      ))}
    </View>
  )
}

/** Short figures keep their columns; anything longer becomes stacked entries, so nothing scrolls sideways. */
function Table({ b }: { b: Of<'table'> }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const grid = b.head.length <= 4 && b.rows.every((r) => r.cells.every((x, i) => (i === 0 ? t(x).length <= 9 : t(x).length <= 3)))
  return (
    <View>
      <Say v={b.caption} variant="callout" weight="bold" accessibilityRole="header" style={{ marginBottom: space.xs }} />
      {grid ? (
        <View style={{ flexDirection: 'row', gap: space.sm, paddingVertical: space.sm, borderBottomWidth: 2, borderBottomColor: c.gold }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {b.head.map((h, i) => (
            <Say key={i} v={h} variant="caption" weight="semi" tone="muted" center={i > 0} style={{ flex: i ? 1 : 1.3 }} />
          ))}
        </View>
      ) : null}
      {b.rows.map((r, i) => (
        <View key={i} style={{ paddingVertical: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
          {grid ? (
            <View accessible accessibilityLabel={r.cells.map((x, j) => (j ? `${t(b.head[j])}: ${t(x)}` : t(x))).join(', ')} style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              {r.cells.map((x, j) => (
                <Say key={j} v={x} variant={j ? 'subheading' : 'callout'} weight="bold" center={j > 0} style={{ flex: j ? 1 : 1.3 }} />
              ))}
            </View>
          ) : (
            <View style={{ gap: space.xs }}>
              {r.cells.map((x, j) =>
                j === 0 ? (
                  <Copy key={j} v={x} weight="bold" />
                ) : b.head.length === 2 ? (
                  <Copy key={j} v={x} d={-1} accessibilityLabel={`${t(b.head[j])}: ${t(x)}`} />
                ) : (
                  <View key={j} accessible accessibilityLabel={`${t(b.head[j])}: ${t(x)}`} style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
                    <Say v={b.head[j]} variant="caption" tone="muted" style={{ width: 92 }} />
                    <Copy v={x} d={-1} style={{ flex: 1 }} />
                  </View>
                ),
              )}
            </View>
          )}
          <Sources refs={r.refs} basis={r.basis} />
        </View>
      ))}
    </View>
  )
}

function Note({ b }: { b: Of<'note'> }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const care = b.tone === 'care'
  return (
    <View style={{ flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: care ? c.goldSoft : c.muted }}>
      {care ? <Glyph name="warning" size={18} color={c.gold} style={{ marginTop: 3 }} /> : null}
      <View style={{ flex: 1 }}>
        {care ? (
          <Txt variant="caption" weight="bold" tone="gold">
            {t({ en: 'Take care', bn: 'সতর্ক থাকুন', ar: 'تنبيه' })}
          </Txt>
        ) : null}
        <Copy v={b.body} d={-1} />
        <Sources refs={b.refs} basis={b.basis} />
      </View>
    </View>
  )
}

function Differ({ b }: { b: Of<'differ'> }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <View style={{ padding: space.lg, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Glyph name="branch" size={15} color={c.gold} weight="semibold" />
        <Txt variant="caption" weight="bold" tone="gold" style={{ flex: 1 }}>
          {t({ en: 'Where the schools differ', bn: 'মাযহাবভেদে মত', ar: 'اختلاف المذاهب' })}
        </Txt>
      </View>
      <Say v={b.topic} display variant="subheading" weight="semi" accessibilityRole="header" style={{ marginTop: space.xs }} />
      {b.views.map((v, i) => (
        <View key={i} style={{ paddingTop: space.md, marginTop: space.md, borderTopWidth: 1, borderTopColor: c.border }}>
          <Say v={v.who} variant="callout" weight="bold" />
          <Copy v={v.view} d={-1} />
          <Sources refs={v.refs} basis={v.basis} />
        </View>
      ))}
    </View>
  )
}

function Links({ b }: { b: Of<'links'> }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {b.items.map((x) => (
        <PressableScale key={x.href} accessibilityRole="link" accessibilityLabel={t(x.label)} onPress={() => openWebPath(x.href)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 46, paddingVertical: space.xs, paddingStart: space.md, paddingEnd: space.lg, borderRadius: radius.pill, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
          <Icon name={x.icon as IconName} size={24} />
          <Say v={x.label} variant="callout" weight="semi" style={{ flexShrink: 1 }} />
        </PressableScale>
      ))}
    </View>
  )
}

/** a block type this version of the app does not know: a type error here, nothing on screen */
const unknown = (_: never): ReactNode => null

export function GuideBlock({ b, slug }: { b: Block; slug: string }): ReactNode {
  switch (b.t) {
    case 'text':
      return (
        <View>
          <Copy v={b.body} />
          <Sources refs={b.refs} basis={b.basis} style={{ marginTop: space.xs }} />
        </View>
      )
    case 'steps':
      return b.items.map((s, i) => <StepRow key={s.id} s={s} n={i + 1} slug={slug} check={b.check} last={i === b.items.length - 1} />)
    case 'list':
      return <List b={b} />
    case 'checklist': {
      const items = blockTicks(b)
      return (
        <View>
          {items.map((x, i) => (
            <CheckRow key={x.id} slug={slug} id={x.id} text={x.label} last={i === items.length - 1} />
          ))}
        </View>
      )
    }
    case 'table':
      return <Table b={b} />
    case 'quran':
      return <QuranPassages refs={b.refs} />
    case 'dua':
      return (
        <View style={{ gap: space.xl }}>
          {b.ids.map((id) => (
            <DuaBlock key={id} id={id} />
          ))}
        </View>
      )
    case 'note':
      return <Note b={b} />
    case 'differ':
      return <Differ b={b} />
    case 'links':
      return <Links b={b} />
    case 'timeline':
      return b.items.map((e, i) => <EventRow key={e.id} e={e} last={i === b.items.length - 1} />)
    default:
      return unknown(b)
  }
}

/** Warnings, shown with the first step of their section in step-by-step mode. */
export const careNotes = (s: Section) => s.blocks.filter((b) => b.t === 'note' && b.tone === 'care')
/** What surrounds the steps and must not be lost there: shown after the last one. */
export const sideNotes = (s: Section) => s.blocks.filter((b) => b.t === 'differ' || (b.t === 'note' && b.tone === 'info') || (b.t === 'list' && b.style === 'dont'))
