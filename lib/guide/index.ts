/** Lookups over the guide data. Pure (no React, no Node, no `server-only`): shared by the website and the mobile app. */
import { guidePath, prophetPath } from './links'
import { guideCategories, guides, prophets, type Block, type Guide, type GuideCategory, type L, type Prophet, type Section, type Step } from '../../data/guide'

export const guideBySlug = (slug: string): Guide | undefined => guides.find((g) => g.slug === slug)
export const guidesIn = (cat: GuideCategory): Guide[] => guides.filter((g) => g.cat === cat)
export const categoryOf = (g: Guide) => guideCategories.find((c) => c.id === g.cat)!
export const prophetBySlug = (slug: string): Prophet | undefined => prophets.find((p) => p.slug === slug)

/** The prophets before and after, in list order. */
export function prophetNeighbours(slug: string): { prev?: Prophet; next?: Prophet } {
  const i = prophets.findIndex((p) => p.slug === slug)
  return i < 0 ? {} : { prev: prophets[i - 1], next: prophets[i + 1] }
}

export const relatedGuides = (g: Guide): Guide[] => g.related.flatMap((s) => guideBySlug(s) ?? [])

/** Everything the reader can tick in a guide, in page order: steps of `check` blocks and checklist items. */
export interface Tickable { section: Section; id: string; label: L }
export const blockTicks = (b: Block): { id: string; label: L }[] =>
  b.t === 'steps' && b.check ? b.items.map((s) => ({ id: s.id, label: s.title }))
    : b.t === 'checklist' ? b.items.map((i) => ({ id: `${b.id}.${i.id}`, label: i.text }))
      : []
export const tickables = (g: Guide): Tickable[] => g.sections.flatMap((section) => section.blocks.flatMap((b) => blockTicks(b).map((x) => ({ section, ...x }))))

/** Steps of the section named by `howTo` (for HowTo structured data). */
export function howToSteps(g: Guide): Step[] {
  const sec = g.howTo ? g.sections.find((s) => s.id === g.howTo) : undefined
  return sec ? sec.blocks.flatMap((b) => (b.t === 'steps' ? b.items : [])) : []
}

/** Rough reading time in minutes from the English copy (200 words a minute). */
export function readingMinutes(g: Guide): number {
  const words = JSON.stringify(g.sections).match(/"en":"[^"]*"/g)?.reduce((n, s) => n + s.split(' ').length, 0) ?? 0
  return Math.max(1, Math.round(words / 200))
}

/** Every page of the guide, for the sitemap. */
export const guidePaths = (): string[] => [guidePath(), ...guides.map((g) => guidePath(g.slug)), prophetPath(), ...prophets.map((p) => prophetPath(p.slug))]
