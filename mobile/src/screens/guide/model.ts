/** Guides and prophets as one article shape, cut into rows for the list, and the runs of step-by-step mode. */
import { tool } from '@shared/data/guide/build'
import { guideCategories, guides, prophets, type Block, type Guide, type GuideCategory, type L, type Section, type Step, type ToolLink } from '@shared/data/guide'
import { categoryOf, guideBySlug, guidesIn, prophetBySlug, prophetNeighbours, readingMinutes, relatedGuides, tickables } from '@shared/lib/guide'
import { guidePath, prophetPath } from '@shared/lib/guide/links'
import { buildSearchIndex, foldText, searchGuides, type Hit, type SearchDoc } from '@shared/lib/guide/search'

export type Kind = 'guide' | 'prophet'
export interface Card { kind: Kind; slug: string; icon: string; name: L; blurb: L }

export interface Article {
  kind: Kind
  slug: string
  path: string
  icon: string
  eyebrow: L
  name: L
  /** Arabic name of a prophet, with the greeting said after it */
  arabic?: string
  greeting?: string
  /** under the name of a prophet: the greeting, the Biblical name, to whom he was sent */
  aside?: L
  lead: L
  minutes?: number
  sections: Section[]
  faqs: Guide['faqs']
  next: Card[]
  prevNext: { prev?: Card; next?: Card } | null
  ticks: { id: string; label: L }[]
}

const cardOf = (g: Guide): Card => ({ kind: 'guide', slug: g.slug, icon: g.icon, name: g.name, blurb: g.blurb })
const prophetCard = (p: (typeof prophets)[number]): Card => ({ kind: 'prophet', slug: p.slug, icon: 'lantern', name: p.name, blurb: p.blurb })

const LESSONS: L = { en: 'What stays with us', bn: 'আমাদের জন্য শিক্ষা', ar: 'ما نتعلّمه' }
export const FAQ: L = { en: 'Questions people ask', bn: 'সচরাচর জিজ্ঞাসা', ar: 'أسئلة شائعة' }

export function articleOf(kind: Kind, slug: string): Article | null {
  if (kind === 'guide') {
    const g = guideBySlug(slug)
    if (!g) return null
    return { kind, slug, path: guidePath(slug), icon: g.icon, eyebrow: categoryOf(g).name, name: g.name, lead: g.summary, minutes: readingMinutes(g), sections: g.sections, faqs: g.faqs, next: relatedGuides(g).map(cardOf), prevNext: null, ticks: tickables(g) }
  }
  const p = prophetBySlug(slug)
  if (!p) return null
  const last = p.slug === 'muhammad'
  const { prev, next } = prophetNeighbours(slug)
  const aka = p.aka && p.aka !== p.name.en ? `; ${p.aka.startsWith('often') ? p.aka : `${p.aka} in the Bible`}` : ''
  return {
    kind, slug, path: prophetPath(slug), icon: 'lantern', name: p.name, lead: p.blurb,
    eyebrow: { en: 'Prophets in the Quran', bn: 'কুরআনের নবীগণ', ar: 'الأنبياء في القرآن' },
    arabic: p.name.ar,
    greeting: last ? 'ﷺ' : 'عليه السلام',
    aside: {
      en: `${last ? 'peace and blessings of Allah be upon him' : 'peace be upon him'}${aka}${p.people ? `. Sent to: ${p.people.en}` : ''}`,
      bn: `${last ? 'সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম' : 'আলাইহিস সালাম'}${p.people ? `। প্রেরিত হন: ${p.people.bn}` : ''}`,
      ar: p.people?.ar ? `أُرسل إلى: ${p.people.ar}` : undefined,
    },
    sections: [
      ...p.parts.map((x): Section => ({ id: x.id, title: x.title, blocks: [{ t: 'text', body: x.body, refs: x.refs }, ...(x.quran ? [{ t: 'quran', refs: x.quran } as Block] : [])] })),
      { id: 'lessons', title: LESSONS, blocks: [{ t: 'list', style: 'plain', items: p.lessons }] },
    ],
    faqs: [], next: [], ticks: [],
    prevNext: { prev: prev && prophetCard(prev), next: next && prophetCard(next) },
  }
}

export const cardFor = (kind: Kind, slug: string): Card | null => {
  if (kind === 'guide') {
    const g = guideBySlug(slug)
    return g ? cardOf(g) : null
  }
  const p = prophetBySlug(slug)
  return p ? prophetCard(p) : null
}

/* ───────── rows ───────── */

type EventItem = Extract<Block, { t: 'timeline' }>['items'][number]
export type Row =
  | { k: 'hero' }
  | { k: 'rail' }
  | { k: 'progress' }
  | { k: 'section'; id: string; title: L; steps?: string }
  | { k: 'step'; s: Step; n: number; check?: boolean; last: boolean }
  | { k: 'event'; e: EventItem; last: boolean }
  | { k: 'block'; id: string; b: Block }
  | { k: 'faq'; i: number }
  | { k: 'note' }
  | { k: 'next' }

/** Long procedures and timelines are one row per item, so only what is on screen is mounted. */
export function rowsOf(a: Article): Row[] {
  const rows: Row[] = [{ k: 'hero' }]
  const contents = a.sections.length + (a.faqs.length ? 1 : 0)
  if (contents > 1) rows.push({ k: 'rail' })
  if (a.ticks.length) rows.push({ k: 'progress' })
  const runs = a.kind === 'guide' ? stepRun(a.slug) : null
  for (const s of a.sections) {
    rows.push({ k: 'section', id: s.id, title: s.title, steps: runs?.steps.find((x) => x.section.id === s.id)?.id })
    s.blocks.forEach((b, i) => {
      if (b.t === 'steps') b.items.forEach((x, j) => rows.push({ k: 'step', s: x, n: j + 1, check: b.check, last: j === b.items.length - 1 }))
      else if (b.t === 'timeline') b.items.forEach((e, j) => rows.push({ k: 'event', e, last: j === b.items.length - 1 }))
      else rows.push({ k: 'block', id: `${s.id}.${i}`, b })
    })
  }
  if (a.faqs.length) rows.push({ k: 'section', id: 'faq', title: FAQ }, ...a.faqs.map((_, i): Row => ({ k: 'faq', i })))
  rows.push({ k: 'note' })
  if (a.next.length || a.prevNext) rows.push({ k: 'next' })
  return rows
}

export const rowKey = (r: Row): string =>
  r.k === 'section' ? `s-${r.id}` : r.k === 'step' ? `t-${r.s.id}` : r.k === 'event' ? `e-${r.e.id}` : r.k === 'block' ? `b-${r.id}` : r.k === 'faq' ? `f-${r.i}` : r.k

/** The row a link points at: a section, step, event or tick (`list.item`). */
export function rowIndexOf(rows: Row[], at: string): number {
  return rows.findIndex((r) => (r.k === 'section' && r.id === at) || (r.k === 'step' && r.s.id === at) || (r.k === 'event' && r.e.id === at) || (r.k === 'block' && r.b.t === 'checklist' && at.startsWith(`${r.b.id}.`)))
}

/* ───────── step-by-step mode ───────── */

export interface RunStep { id: string; step: Step; section: Section; check: boolean; /** first step of its section */ first: boolean }
export interface StepRun { steps: RunStep[]; sections: Section[] }

/** Steps that make sense one at a time: everything tickable, otherwise the section the guide marks as its how-to. */
export function stepRun(slug: string): StepRun | null {
  const g = guideBySlug(slug)
  if (!g) return null
  const of = (keep: (s: Section, b: Extract<Block, { t: 'steps' }>) => boolean) =>
    g.sections.flatMap((section) => {
      const own = section.blocks.flatMap((b) => (b.t === 'steps' && keep(section, b) ? b.items.map((step) => ({ id: step.id, step, section, check: !!b.check })) : []))
      return own.map((x, i): RunStep => ({ ...x, first: i === 0 }))
    })
  const ticked = of((_, b) => !!b.check)
  const steps = ticked.length ? ticked : of((s) => s.id === g.howTo)
  if (steps.length < 2) return null
  return { steps, sections: g.sections.filter((s) => steps.some((x) => x.section === s)) }
}

/* ───────── hub ───────── */

export type Layout = 'lead' | 'journey' | 'tiles' | 'list'
export interface Chapter { id: GuideCategory; icon: string; name: L; blurb: L; guides: Guide[]; layout: Layout; tools: ToolLink[]; prophets: boolean }

const offered = new Set<string>()
/** How a chapter is drawn follows from what is in it, so new guides need no change here. */
export const chapters: Chapter[] = guideCategories.flatMap((c, i): Chapter[] => {
  const list = guidesIn(c.id)
  if (!list.length) return []
  const layout: Layout = i === 0 ? 'lead' : list.filter((g) => tickables(g).length).length * 2 > list.length ? 'journey' : list.length > 5 ? 'tiles' : 'list'
  // lessons and tools these guides point at, lessons first; each is offered once, in the first chapter that uses it
  const tools = new Map<string, ToolLink>()
  if (layout !== 'lead') for (const g of list) for (const s of g.sections) for (const b of s.blocks) if (b.t === 'links') for (const x of b.items) if (!x.href.startsWith('/guide') && !offered.has(x.href)) tools.set(x.href, x)
  const picked = [...tools.values()].sort((a, b) => +b.href.startsWith('/learn') - +a.href.startsWith('/learn')).slice(0, 3)
  for (const x of picked) offered.add(x.href)
  return [{ ...c, guides: list, layout, tools: picked, prophets: c.id === 'stories' && prophets.length > 0 }]
})

const toolDocs = (): SearchDoc[] => Object.values(tool).map((x) => ({ kind: 'guide', slug: x.href, icon: x.icon, name: x.label, blurb: { en: 'In the app', bn: 'অ্যাপে আছে', ar: 'في التطبيق' }, words: foldText(x.href.replace(/[/-]/g, ' ')), parts: [] }))

let index: SearchDoc[] | null = null
/** Built on first use: folding every keyword takes a moment on a phone. */
export const searchIndex = () => (index ??= [...toolDocs(), ...buildSearchIndex()])
/** Guides, prophets, and the lessons and tools outside the guide (their slug is a path). */
export const search = (q: string): Hit[] => searchGuides(searchIndex(), q, 24)

export { guides, prophets, tickables, guideBySlug, type Guide, type Step, type Section, type L }
