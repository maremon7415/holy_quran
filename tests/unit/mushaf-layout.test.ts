import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import layoutJson from '@/data/mushaf/layout.json'
import { chapters } from '@/lib/quran/chapters'
import { pageStart } from '@/lib/hifz/pages'
import {
  ayahWords, getMushafPage, juzOfAyah, MUSHAF_PAGES, pageAyahs, pageOfAyah, pageOfJuz, pageOfSurah, spreadOf, wordCount,
} from '@/lib/mushaf/layout'
import { BASMALA_GLYPHS, BASMALA_TEXT, fontsAround, juzNameAr, pageFontUrl } from '@/lib/mushaf/fonts'
import type { JuzInfo, Verse } from '@/lib/quran/types'

const read = <T,>(f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/quran', f), 'utf8')) as T
const corpus = new Map<string, Verse>()
for (let s = 1; s <= 114; s++) for (const v of read<Verse[]>(`surah/${s}.json`)) corpus.set(v.k, v)
const pages = Array.from({ length: MUSHAF_PAGES }, (_, i) => getMushafPage(i + 1))
const items = pages.flatMap((p) => p.lines.flatMap((l) => (l.kind === 'text' ? l.items.map((it) => ({ ...it, page: p.page })) : [])))

describe('mushaf layout', () => {
  it('has 604 pages of 15 lines (8 on the two opening pages) and no empty line', () => {
    expect(pages).toHaveLength(604)
    for (const p of pages) {
      expect(p.lines.length, `page ${p.page}`).toBe(p.page <= 2 ? 8 : 15)
      for (const l of p.lines) if (l.kind === 'text') expect(l.items.length, `page ${p.page}`).toBeGreaterThan(0)
      expect(p.em).toBeGreaterThan(8)
    }
  })

  it('contains all 6236 ayahs once, in order, every word in sequence and each with one end mark', () => {
    const ends = items.filter((i) => i.end).map((i) => i.key)
    expect(ends).toEqual([...corpus.keys()])
    expect(ends).toHaveLength(6236)
    let i = 0
    for (const k of corpus.keys()) {
      const [s, a] = k.split(':').map(Number)
      for (let w = 1; w <= wordCount(s, a) + 1; w++, i++) {
        if (items[i].key !== k || items[i].word !== w) throw new Error(`item ${i}: ${items[i].key}/${items[i].word}, expected ${k}/${w}`)
      }
    }
    expect(i).toBe(items.length)
  })

  it('starts every page on the ayah lib/hifz/pages.ts and the corpus say', () => {
    for (const p of pages) {
      const first = p.lines.find((l) => l.kind === 'text')!
      if (first.kind !== 'text') throw new Error('unreachable')
      expect([first.items[0].surah, first.items[0].ayah], `page ${p.page}`).toEqual(pageStart(p.page))
      expect(first.items[0].word).toBe(1) // the Madani mushaf never breaks an ayah across pages
    }
    for (const it of items) if (corpus.get(it.key)!.p !== it.page) throw new Error(`${it.key} on page ${it.page}`)
  })

  it('joins back to the corpus text exactly, word for word', () => {
    for (const [k, v] of corpus) {
      const [s, a] = k.split(':').map(Number)
      const words = ayahWords(k, v.ar)
      if (words.length !== wordCount(s, a)) throw new Error(`${k}: ${words.length} words, layout has ${wordCount(s, a)}`)
      if (words.join(' ') !== v.ar.trim().replace(/\s+/g, ' ')) throw new Error(`${k}: text changed`)
    }
  })

  it('puts each surah title, then the basmala, on the lines right before ayah 1', () => {
    const flat = pages.flatMap((p) => p.lines)
    for (const c of chapters) {
      const at = flat.findIndex((l) => l.kind === 'title' && l.surah === c.id)
      expect(at, c.nameSimple).toBeGreaterThanOrEqual(0)
      const basmala = c.id !== 1 && c.id !== 9
      expect(flat[at + 1].kind).toBe(basmala ? 'basmala' : 'text')
      const first = flat[at + (basmala ? 2 : 1)]
      expect(first.kind === 'text' && first.items[0].key).toBe(`${c.id}:1`)
      expect(first.kind === 'text' && first.items[0].word).toBe(1)
    }
    expect(flat.filter((l) => l.kind === 'title')).toHaveLength(114)
    expect(flat.filter((l) => l.kind === 'basmala')).toHaveLength(112)
  })

  it('gives every item its own glyphs, never repeated within a page', () => {
    for (const p of pages) {
      const g = p.lines.flatMap((l) => (l.kind === 'text' ? l.items.map((i) => i.glyph) : [])).join('')
      expect(new Set(g).size, `page ${p.page}`).toBe(g.length)
      expect(/^[\ufb51-\ufbb1\ufbd3-\ufd3d\ufd50-\ufdff]+$/.test(g)).toBe(true)
    }
    const l = getMushafPage(1).lines[1]
    expect(l.kind === 'text' && l.items.slice(0, 4).map((i) => i.glyph).join('')).toBe(BASMALA_GLYPHS)
    expect(BASMALA_TEXT).toBe(corpus.get('1:1')!.ar)
  })

  it('finds pages by ayah, surah and juz', () => {
    for (const [k, v] of corpus) {
      const [s, a] = k.split(':').map(Number)
      if (pageOfAyah(s, a) !== v.p || juzOfAyah(s, a) !== v.j) throw new Error(k)
    }
    expect(pageOfSurah(1)).toBe(1)
    expect(pageOfSurah(4)).toBe(76) // title on the last line of the page before its first ayah
    expect(pageOfSurah(114)).toBe(604)
    for (const j of read<JuzInfo[]>('juzs.json')) {
      const s = Math.min(...Object.keys(j.map).map(Number))
      expect(pageOfJuz(j.juz)).toBe(corpus.get(`${s}:${j.map[String(s)].split('-')[0]}`)!.p)
    }
    expect(spreadOf(3)).toEqual([3, 4])
    expect(spreadOf(604)).toEqual([603, 604])
    expect(pageAyahs(604).map((x) => x.key).at(-1)).toBe('114:6')
    expect(pageAyahs(3)[0]).toEqual({ key: '2:6', surah: 2, ayah: 6, ends: true })
  })

  it('stays small and holds no Quran text', () => {
    const s = JSON.stringify(layoutJson)
    expect(s.length).toBeLessThan(64 * 1024)
    expect(/[\u0600-\u06ff]/.test(s)).toBe(false)
  })

  it('builds font urls and names', () => {
    expect(pageFontUrl(3)).toBe('https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p3.woff2')
    expect(pageFontUrl(604, 'ttf')).toMatch(/\/v1\/ttf\/p604\.ttf$/)
    expect(fontsAround(10)).toEqual([10, 11, 9, 12, 8, 1])
    expect(fontsAround(1)).toEqual([1, 2, 3])
    expect(new Set(Array.from({ length: 30 }, (_, i) => juzNameAr(i + 1))).size).toBe(30)
  })
})
