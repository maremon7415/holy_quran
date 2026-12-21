/** Search over guides and prophets in English, Bangla and Arabic. Pure; the index is built once on the server and sent to the client. */
import { guides, prophets, type L } from '../../data/guide'
import { tool } from '../../data/guide/build'
import type { ToolLink } from '../../data/guide/types'
import { detectScript, normalizeFor } from '../quran/normalize'

export interface SearchDoc {
  kind: 'guide' | 'prophet'
  slug: string
  icon: string
  name: L
  blurb: L
  /** normalised words searched besides the name, most important first */
  words: string
  /** sections or story parts, so a hit can open the right place */
  parts: { id: string; title: L; words: string }[]
}

/** Each script is folded with its own rules, then everything is one searchable string. */
export const foldText = (s: string) => {
  const byScript = { en: '', bn: '', ar: '' }
  for (const w of s.split(/\s+/)) byScript[detectScript(w)] += ' ' + w
  return (['en', 'bn', 'ar'] as const).map((k) => (byScript[k] ? normalizeFor(byScript[k], k) : '')).filter(Boolean).join(' ')
}
const all = (...ls: (L | undefined)[]) => foldText(ls.flatMap((x) => (x ? [x.en, x.bn, x.ar ?? ''] : [])).join(' '))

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

export interface Hit { doc: SearchDoc; score: number; part?: SearchDoc['parts'][number] }

/** Words that carry no meaning in "how to pray witr" style questions. */
const STOP = new Set(['how', 'to', 'do', 'the', 'a', 'an', 'of', 'in', 'is', 'for', 'what', 'and', 'niyom', 'কিভাবে', 'কীভাবে', 'করব', 'কি', 'কী', 'এর', 'ও', 'নিয়ম', 'নিয়ম', 'করার'].map(foldText))

const wordScore = (hay: string, w: string, exact: number, start: number, inside: number) =>
  ` ${hay} `.includes(` ${w} `) ? exact : ` ${hay}`.includes(` ${w}`) ? start : w.length > 2 && hay.includes(w) ? inside : 0

/** Every meaningful word of the query must be found somewhere in the document. */
export function searchGuides(index: SearchDoc[], query: string, limit = 12): Hit[] {
  const raw = foldText(query).split(' ').filter(Boolean)
  const words = raw.filter((w) => !STOP.has(w))
  const q = words.length ? words : raw
  if (!q.length) return []
  const hits: Hit[] = []
  for (const doc of index) {
    const name = all(doc.name)
    let score = 0
    let ok = true
    for (const w of q) {
      const part = doc.parts.reduce((m, p) => Math.max(m, wordScore(p.words, w, 14, 10, 4)), 0)
      const s = Math.max(wordScore(name, w, 60, 45, 20), wordScore(doc.words, w, 30, 22, 8), part)
      if (!s) { ok = false; break }
      score += s
    }
    if (!ok) continue
    // open the section that answers best, unless the guide itself is what was asked for
    let best: { part: SearchDoc['parts'][number]; s: number } | undefined
    for (const part of doc.parts) {
      const s = q.reduce((n, w) => n + wordScore(part.words, w, 3, 2, 1), 0)
      if (s > (best?.s ?? 0)) best = { part, s }
    }
    const nameHit = q.every((w) => wordScore(name, w, 1, 1, 0))
    hits.push({ doc, score, part: nameHit ? undefined : best?.part })
  }
  return hits.sort((a, b) => b.score - a.score || index.indexOf(a.doc) - index.indexOf(b.doc)).slice(0, limit)
}

/** Words people use for the site's own lessons and tools, besides their labels. */
const TOOL_WORDS: Partial<Record<keyof typeof tool, string>> = {
  salah: 'salah salat namaz pray prayer learn নামাজ নামায সালাত নিয়ম শিক্ষা صلاة الصلاة',
  wudu: 'wudu wudhu ablution ozu অজু ওজু ওযু وضوء',
  kalima: 'kalima kalma shahadah কালেমা কালিমা',
  prayerTimes: 'time timing azan adhan আজান ওয়াক্ত নামাজের সময় مواقيت',
  zakat: 'zakat nisab যাকাত জাকাত নিসাব زكاة',
  ramadan: 'sehri suhoor iftar ramadan timetable রমজান সেহরি ইফতার',
  adhkar: 'dhikr zikr adhkar যিকির জিকির أذكار',
  quran: 'quran koran কুরআন কোরআন',
  names: 'names allah asma husna আসমাউল হুসনা',
}
const toolDocs = (Object.keys(tool) as (keyof typeof tool)[]).map((k) => ({ link: tool[k] as ToolLink, label: all(tool[k].label), words: foldText(TOOL_WORDS[k] ?? '') }))

/** Lessons and tools elsewhere on the site that answer the query (how to pray, wudu, zakat …); shown above the guides. */
export function searchTools(query: string, limit = 2): ToolLink[] {
  const raw = foldText(query).split(' ').filter(Boolean)
  const words = raw.filter((w) => !STOP.has(w))
  const q = words.length ? words : raw
  if (!q.some((w) => w.length > 1)) return []
  return toolDocs
    .map((d) => ({ d, s: q.reduce((n, w) => { const x = Math.max(wordScore(d.label, w, 3, 2, 0), wordScore(d.words, w, 3, 2, 0)); return x ? n + x : -Infinity }, 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.d.link)
}
