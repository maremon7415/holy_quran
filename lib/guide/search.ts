/** Builds the search index over guides and prophets in English, Bangla and Arabic. Pure; runs once on the server, the client gets the result. */
import { guides, prophets } from '../../data/guide'
import { all, foldText, type SearchDoc } from './search-query'

export * from './search-query'

export function buildSearchIndex(): SearchDoc[] {
  return [
    ...guides.map((g): SearchDoc => ({
      kind: 'guide', slug: g.slug, icon: g.icon, name: g.name, blurb: g.blurb,
      words: foldText(g.keywords.join(' ')) + ' ' + all(g.blurb),
      parts: g.sections.map((s) => ({
        id: s.id, title: s.title,
        words: all(s.title, ...s.blocks.flatMap((b) => (b.t === 'steps' ? b.items.map((x) => x.title) : b.t === 'table' ? [b.caption, ...b.rows.map((r) => r.cells[0])] : b.t === 'differ' ? [b.topic] : b.t === 'timeline' ? b.items.map((x) => x.title) : []))),
      })),
    })),
    ...prophets.map((p): SearchDoc => ({
      kind: 'prophet', slug: p.slug, icon: 'lantern', name: p.name, blurb: p.blurb,
      words: foldText([...p.keywords, p.aka ?? ''].join(' ')) + ' ' + all(p.blurb),
      parts: p.parts.map((x) => ({ id: x.id, title: x.title, words: all(x.title) })),
    })),
  ]
}
