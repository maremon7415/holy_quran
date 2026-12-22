import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { guideCategories, guideDuas, guides, prophets, siteDuas, type Block, type L, type Sourced } from '@/data/guide'
import { guideHadith } from '@/data/guide/hadith'
import { blockTicks, guideBySlug, guidePaths, guidesIn, howToSteps, prophetNeighbours, tickables } from '@/lib/guide'
import { resolveDua } from '@/lib/guide/duas'
import { guideAlternates } from '@/lib/guide/links'
import { clearTicks, normalizeTicks, progressOf, toggleTick } from '@/lib/guide/progress'
import { parseGuideRef } from '@/lib/guide/refs'
import { buildSearchIndex, searchGuides, searchTools } from '@/lib/guide/search'
import { todayGuides } from '@/lib/guide/today'

const root = path.resolve(__dirname, '../..')
const dup = (a: string[]) => a.filter((x, i) => a.indexOf(x) !== i)
const sourced = (x: Sourced) => !!x.refs?.length || !!x.basis

/** every {en, bn} pair in the data, with where it was found */
const texts: { at: string; l: L }[] = []
const collect = (v: unknown, at: string) => {
  if (!v || typeof v !== 'object') return
  if (Array.isArray(v)) return v.forEach((x, i) => collect(x, `${at}[${i}]`))
  const o = v as Record<string, unknown>
  if (typeof o.en === 'string' && 'bn' in o) texts.push({ at, l: o as unknown as L })
  else for (const [k, x] of Object.entries(o)) collect(x, `${at}.${k}`)
}
guides.forEach((g) => collect(g, g.slug))
prophets.forEach((p) => collect(p, `prophets/${p.slug}`))
guideDuas.forEach((d) => collect(d, `dua ${d.id}`))

describe('guide data', () => {
  it('covers every category with unique slugs, and links only to guides that exist', () => {
    expect(dup(guides.map((g) => g.slug))).toEqual([])
    expect(guides.map((g) => g.slug)).not.toContain('prophets') // reserved route
    for (const c of guideCategories) expect(guidesIn(c.id).length, c.id).toBeGreaterThan(0)
    for (const g of guides) {
      expect(g.related.filter((s) => !guideBySlug(s) || s === g.slug), g.slug).toEqual([])
      expect(g.related.length, g.slug).toBeGreaterThan(0)
      expect(fs.existsSync(path.join(root, `public/icons/ui/${g.icon}.png`)), g.icon).toBe(true)
    }
  })

  it('has filled English and Bangla text everywhere, each in its own script', () => {
    const bad = texts.filter(({ l }) => !l.en.trim() || !l.bn?.trim() || (/[a-z]{4}/i.test(l.en) && !/[\u0980-\u09FF]/.test(l.bn)) || /[\u0980-\u09FF]/.test(l.en))
    expect(bad.map((x) => `${x.at}: ${x.l.en} | ${x.l.bn}`)).toEqual([])
  })

  it('gives Arabic to UI labels: guide, section and prophet names', () => {
    const noAr = [...guides.flatMap((g) => [g.name, ...g.sections.map((s) => s.title)]), ...prophets.map((p) => p.name), ...guideCategories.map((c) => c.name)].filter((x) => !x.ar)
    expect(noAr.map((x) => x.en)).toEqual([])
  })

  it('states a source or a basis for every step, list item, view and event', () => {
    const missing: string[] = []
    const check = (b: Block, at: string) => {
      const items: Sourced[] = b.t === 'steps' || b.t === 'list' || b.t === 'timeline' ? b.items : b.t === 'differ' ? b.views : []
      items.forEach((x, i) => { if (!sourced(x)) missing.push(`${at} ${b.t}[${i}]`) })
    }
    for (const g of guides) for (const s of g.sections) s.blocks.forEach((b) => check(b, `${g.slug}#${s.id}`))
    for (const p of prophets) for (const x of [...p.parts, ...p.lessons]) if (!sourced(x)) missing.push(`prophets/${p.slug}`)
    expect(missing).toEqual([])
  })

  it('keeps section, step and checklist ids unique inside a guide (they are anchors and saved ticks)', () => {
    for (const g of guides) {
      expect(dup(g.sections.map((s) => s.id)), g.slug).toEqual([])
      expect(dup(tickables(g).map((x) => x.id)), g.slug).toEqual([])
      expect(tickables(g).every((x) => /^[a-z0-9.-]+$/.test(x.id)), g.slug).toBe(true)
    }
    for (const p of prophets) expect(dup(p.parts.map((x) => x.id)), p.slug).toEqual([])
  })

  it('resolves every dua that is named', () => {
    const ids = guides.flatMap((g) => g.sections.flatMap((s) => s.blocks.flatMap((b) => (b.t === 'dua' ? b.ids : b.t === 'steps' ? b.items.flatMap((x) => x.duas ?? []) : []))))
    expect(ids.length).toBeGreaterThan(20)
    expect(ids.filter((id) => !resolveDua(id))).toEqual([])
    for (const id of ids) { const d = resolveDua(id)!; expect(d.ar || d.quran, id).toBeTruthy(); expect(d.refs.length || d.source, id).toBeTruthy() }
  })

  it('registers every hadith it cites and parses every ref', () => {
    const refs = new Set<string>()
    JSON.stringify([guides, prophets, guideDuas, siteDuas], (k, v) => { if (k === 'refs') (v as string[]).forEach((r) => { if (/^[a-z]+:/.test(r)) refs.add(r) }); return v })
    const known = new Set(guideHadith.map((h) => h.id))
    expect([...refs].filter((r) => !r.startsWith('q:') && !known.has(r))).toEqual([])
    expect([...refs].filter((r) => !parseGuideRef(r))).toEqual([])
    expect([...known].filter((id) => !refs.has(id))).toEqual([])
  })

  it('has matching table widths and links to pages that exist', () => {
    for (const g of guides) for (const s of g.sections) for (const b of s.blocks) {
      if (b.t === 'table') for (const r of b.rows) expect(r.cells.length, `${g.slug}#${s.id}`).toBe(b.head.length)
      if (b.t === 'links') for (const x of b.items) {
        const [, a, slug] = x.href.split('/')
        if (a === 'guide') { expect(slug === 'prophets' || !!guideBySlug(slug), x.href).toBe(true); continue }
        expect(fs.existsSync(path.join(root, 'app', a)), x.href).toBe(true)
      }
    }
  })

  it('offers HowTo steps where it says so', () => {
    for (const g of guides.filter((x) => x.howTo)) expect(howToSteps(g).length, g.slug).toBeGreaterThan(1)
  })

  it('names the 25 prophets once each, in order', () => {
    expect(prophets).toHaveLength(25)
    expect(prophets.map((p) => p.n)).toEqual(prophets.map((_, i) => i + 1))
    expect(prophetNeighbours('adam')).toMatchObject({ prev: undefined, next: { slug: 'idris' } })
    expect(prophetNeighbours('muhammad').next).toBeUndefined()
  })
})

describe('guide search', () => {
  const index = buildSearchIndex()
  const top = (q: string) => searchGuides(index, q)[0]?.doc.slug
  it.each([
    ['umrah', 'umrah'], ['how to do ghusl', 'ghusl'], ['tahajjud', 'tahajjud'], ['yusuf', 'yusuf'], ['joseph', 'yusuf'], ['new muslim', 'new-muslim'],
    ['ওমরাহ', 'umrah'], ['গোসলের নিয়ম', 'ghusl'], ['জানাজার নামাজ', 'janazah-prayer'], ['বিতর', 'witr'], ['ইউসুফ', 'yusuf'],
    ['العمرة', 'umrah'], ['يوسف', 'yusuf'],
  ])('%s → %s', (q, slug) => expect(top(q)).toBe(slug))
  it('points at the section that answers', () => {
    const hit = searchGuides(index, 'muzdalifah').find((h) => h.doc.slug === 'hajj')
    expect(hit?.part).toBeTruthy()
  })
  it('every dua a guide names has a source, and Bangla pronunciation unless it is from the Quran', () => {
    const ids = new Set(guides.flatMap((g) => g.sections.flatMap((x) => x.blocks.flatMap((b) => (b.t === 'dua' ? b.ids : b.t === 'steps' ? b.items.flatMap((y) => y.duas ?? []) : [])))))
    for (const id of ids) {
      const d = resolveDua(id)!
      expect(d.refs.length || d.note, id).toBeTruthy()
      expect(d.tlBn || d.quran, id).toBeTruthy()
    }
    expect(resolveDua('surah-ikhlas-falaq-nas')!.passages).toHaveLength(3)
  })
  it.each([['wudu', '/learn/wudu'], ['how to pray', '/learn/salah'], ['namaz', '/learn/salah'], ['অজুর নিয়ম', '/learn/wudu'], ['নামাজ', '/learn/salah'], ['الوضوء', '/learn/wudu'], ['zakat', '/zakat-calculator']])('offers the lesson or tool for %s', (q, href) => expect(searchTools(q)[0]?.href).toBe(href))
  it('returns nothing for nonsense and for an empty query', () => {
    expect(searchGuides(index, 'zzzzqq')).toEqual([])
    expect(searchTools('janazah')).toEqual([])
    expect(searchTools('')).toEqual([])
    expect(searchGuides(index, '   ')).toEqual([])
  })
})

describe('guide progress', () => {
  it('ticks, unticks and clears without touching other guides', () => {
    const a = toggleTick({}, 'umrah', 'ihram', 5)
    const b = toggleTick(a, 'hajj', 'x', 6)
    expect(b).toEqual({ umrah: { ihram: 5 }, hajj: { x: 6 } })
    expect(toggleTick(b, 'umrah', 'ihram', 7)).toEqual({ hajj: { x: 6 } })
    expect(clearTicks(b, 'hajj')).toEqual({ umrah: { ihram: 5 } })
    expect(a).toEqual({ umrah: { ihram: 5 } })
  })
  it('counts only ids that still exist and finds the next step', () => {
    expect(progressOf({ g: { a: 1, gone: 1 } }, 'g', ['a', 'b'])).toEqual({ done: 1, total: 2, next: 'b' })
  })
  it('drops malformed stored data', () => {
    expect(normalizeTicks({ umrah: { a: 1, b: 'x', 'c<': 2 }, 'Bad Slug': { a: 1 }, hajj: [] })).toEqual({ umrah: { a: 1 } })
    expect(normalizeTicks('x')).toEqual({})
  })
  it('makes the Umrah and Hajj steps and the packing list tickable', () => {
    expect(tickables(guideBySlug('umrah')!).length).toBeGreaterThan(8)
    expect(tickables(guideBySlug('hajj')!).length).toBeGreaterThan(15)
    expect(tickables(guideBySlug('ihram')!).some((x) => x.id.startsWith('pack.'))).toBe(true)
    expect(blockTicks({ t: 'quran', refs: [] })).toEqual([])
  })
})

describe('guides for today', () => {
  const plain = { m: 3, d: 20 }
  const slugs = (weekday: number, hour: number, hijri: { m: number; d: number }) => todayGuides({ weekday, hour, hijri }).map((x) => x.slug)
  it('follows the calendar', () => {
    expect(slugs(5, 9, plain)[0]).toBe('friday')
    expect(slugs(1, 9, plain)[0]).toBe('voluntary-fasts')
    expect(slugs(2, 20, { m: 9, d: 21 })[0]).toBe('itikaf')
    expect(slugs(2, 8, { m: 10, d: 1 })[0]).toBe('eid-prayer')
    expect(slugs(2, 8, { m: 12, d: 10 })).toContain('qurbani')
  })
  it('never suggests a voluntary fast on days when fasting is forbidden', () => {
    for (let w = 0; w < 7; w++) for (const hijri of [{ m: 10, d: 1 }, ...[10, 11, 12, 13].map((d) => ({ m: 12, d }))]) expect(todayGuides({ weekday: w, hour: 9, hijri }, 9).map((x) => x.slug)).not.toContain('voluntary-fasts')
  })
  it('always gives three different guides that exist', () => {
    for (let w = 0; w < 7; w++) for (const hour of [2, 8, 14, 20]) for (let m = 1; m <= 12; m++) for (const d of [1, 9, 13, 25, 30]) {
      const s = slugs(w, hour, { m, d })
      expect(new Set(s).size).toBe(3)
      expect(s.every((x) => guideBySlug(x))).toBe(true)
    }
  })
})

it('pairs English and Bangla URLs', () => {
  expect(guideAlternates('/guide/umrah', 'bn')).toEqual({ canonical: '/bn/guide/umrah', languages: { en: '/guide/umrah', bn: '/bn/guide/umrah', 'x-default': '/guide/umrah' } })
})

describe('paths', () => {
  it('lists every page once', () => expect(new Set(guidePaths()).size).toBe(guides.length + prophets.length + 2))
})
