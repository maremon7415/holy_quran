// Builds data/mushaf/layout.json: the line-by-line layout of the 604-page, 15-line Madani mushaf (KFGQPC 1405H print, "QCF v1").
// Run: node scripts/fetch-mushaf-layout.mjs   (downloads are cached in $MUSHAF_CACHE or the OS temp dir, so a re-run is offline)
//
// Edition. api.quran.com carries two editions of the same 604 pages: v1 (code_v1 / line_v1 / v1_page, the 1405H print) and v2
// (code_v2 / line_v2 / v2_page, the 1421H print). Lines and 26-odd page starts differ between them, and each edition has its own fonts,
// so fields must never be mixed. The plain `line_number` is v2 unless `mushaf=2` is passed. We use v1 throughout because its page starts
// are the ones the whole app already uses (lib/hifz/pages.ts, `p` in data/quran/surah/*.json), and its fonts are half the size.
//
// Why the output is so small. In the v1 fonts the glyph codes of a page run consecutively through one fixed code-point sequence, and the
// ayahs follow one another, so only counts have to be stored. This script checks both facts and fails loudly if they ever stop holding.
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const API = 'https://api.quran.com/api/v4/verses/by_page'
const FIELDS = 'code_v1,line_v1,v1_page,text_uthmani'
const FONT = (p) => `https://verses.quran.foundation/fonts/quran/hafs/v1/ttf/p${p}.ttf`
const CACHE = process.env.MUSHAF_CACHE || path.join(os.tmpdir(), 'noor-mushaf-cache')
const OUT = path.join(process.cwd(), 'data', 'mushaf')
const CORPUS = path.join(process.cwd(), 'data', 'quran')
const PAGES = 604
const CONCURRENCY = 3

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function cached(name, url, tries = 5) {
  const file = path.join(CACHE, name)
  try { return await fs.readFile(file) } catch {}
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { accept: '*/*' } })
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      const buf = Buffer.from(await res.arrayBuffer())
      await fs.writeFile(file, buf)
      return buf
    } catch (e) {
      if (i === tries - 1) throw e
      await sleep(1000 * 2 ** i)
    }
  }
}

/** Runs `fn` over 1..PAGES with a few workers. */
async function eachPage(label, fn) {
  let next = 1
  const work = async () => {
    while (next <= PAGES) {
      const p = next++
      await fn(p)
      if (p % 50 === 0) process.stdout.write(`${label} ${p}\r`)
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, work))
}

/** The code points the v1 page fonts are filled with, in order. Mirrored by glyphAt() in lib/mushaf/layout.ts. */
const SEQUENCE = [...range(0xfb51, 0xfbb1), ...range(0xfbd3, 0xfd3d), ...range(0xfd50, 0xfdff)]
function range(a, b) { return Array.from({ length: b - a + 1 }, (_, i) => a + i) }

/** Minimal TrueType reader: advance widths (in em) by code point. */
function advances(buf) {
  const tables = {}
  for (let i = 0, n = buf.readUInt16BE(4); i < n; i++) {
    const o = 12 + i * 16
    tables[buf.toString('latin1', o, o + 4)] = buf.readUInt32BE(o + 8)
  }
  const upm = buf.readUInt16BE(tables.head + 18)
  const nMetrics = buf.readUInt16BE(tables.hhea + 34)
  const width = (g) => buf.readUInt16BE(tables.hmtx + Math.min(g, nMetrics - 1) * 4) / upm
  const cmap = tables.cmap
  let sub = 0
  for (let i = 0, n = buf.readUInt16BE(cmap + 2); i < n; i++) {
    const at = cmap + buf.readUInt32BE(cmap + 8 + i * 8)
    if (buf.readUInt16BE(cmap + 4 + i * 8) === 3 && buf.readUInt16BE(at) === 4) sub = at
  }
  if (!sub) throw new Error('no format 4 cmap')
  const segs = buf.readUInt16BE(sub + 6) / 2
  return (cp) => {
    for (let i = 0; i < segs; i++) {
      if (buf.readUInt16BE(sub + 14 + i * 2) < cp) continue
      const start = buf.readUInt16BE(sub + 16 + segs * 2 + i * 2)
      if (start > cp) return null
      const delta = buf.readUInt16BE(sub + 16 + segs * 4 + i * 2)
      const ro = sub + 16 + segs * 6 + i * 2
      const off = buf.readUInt16BE(ro)
      const g = off === 0 ? (cp + delta) & 0xffff : buf.readUInt16BE(ro + off + (cp - start) * 2)
      return g ? width(off === 0 ? g : (g + delta) & 0xffff) : null
    }
    return null
  }
}

async function main() {
  await fs.mkdir(CACHE, { recursive: true })
  await fs.mkdir(OUT, { recursive: true })
  const chapters = JSON.parse(await fs.readFile(path.join(CORPUS, 'chapters.json'), 'utf8'))

  // ---- words, in mushaf order
  const raw = []
  await eachPage('layout', async (p) => {
    const buf = await cached(`v1-${p}.json`, `${API}/${p}?words=true&word_fields=${FIELDS}&per_page=50&mushaf=2`)
    const d = JSON.parse(buf.toString('utf8'))
    if (d.pagination.next_page) throw new Error(`page ${p}: more than one API page`)
    raw[p] = d.verses
  })
  const words = [] // { page, line, surah, ayah, n, end, glyphs }
  const seen = new Set()
  const counts = chapters.map(() => [])
  for (let p = 1; p <= PAGES; p++) {
    for (const v of raw[p]) {
      if (seen.has(v.verse_key)) continue
      seen.add(v.verse_key)
      const [surah, ayah] = v.verse_key.split(':').map(Number)
      if (counts[surah - 1].length !== ayah - 1) throw new Error(`${v.verse_key} out of order`)
      counts[surah - 1].push(v.words.length - 1)
      v.words.forEach((w, i) => {
        const end = w.char_type_name === 'end'
        if (w.position !== i + 1 || end !== (i === v.words.length - 1)) throw new Error(`${v.verse_key} word ${i + 1}`)
        words.push({ page: w.v1_page, line: w.line_v1, surah, ayah, n: i + 1, end, glyphs: w.code_v1.replace(/\s/g, '') })
      })
    }
  }
  for (const c of chapters) if (counts[c.id - 1].length !== c.versesCount) throw new Error(`surah ${c.id}: ${counts[c.id - 1].length} ayahs`)

  // ---- lines
  const lines = Array.from({ length: PAGES + 1 }, () => new Map())
  let prev = 0
  for (const w of words) {
    const at = w.page * 100 + w.line
    if (at < prev) throw new Error(`line order at ${w.surah}:${w.ayah}`)
    prev = at
    const m = lines[w.page]
    m.set(w.line, [...(m.get(w.line) ?? []), w])
  }

  // titles and basmalas fill the gaps before ayah 1
  const heads = Array.from({ length: PAGES + 1 }, () => new Map())
  const rows = (p) => (p <= 2 ? 8 : 15)
  for (const c of chapters) {
    const w = words.find((x) => x.surah === c.id && x.ayah === 1)
    let [p, l] = [w.page, w.line]
    const back = () => { l--; if (l < 1) { p--; l = rows(p) } if (lines[p].has(l)) throw new Error(`surah ${c.id}: no room for its heading`) }
    if (c.bismillahPre) { back(); heads[p].set(l, 'b') }
    back(); heads[p].set(l, `s${c.id}`)
  }

  // ---- natural line widths, from the fonts: gives the font size of each page and tells centred lines apart
  const width = []
  const natural = Array.from({ length: PAGES + 1 }, () => new Map())
  await eachPage('fonts ', async (p) => {
    const adv = advances(await cached(`v1-p${p}.ttf`, FONT(p)))
    for (const [l, ws] of lines[p]) {
      let sum = 0
      for (const w of ws) for (const ch of w.glyphs) {
        const a = adv(ch.codePointAt(0))
        if (a == null) throw new Error(`page ${p}: glyph ${ch.codePointAt(0).toString(16)} missing from its font`)
        sum += a
      }
      natural[p].set(l, sum)
    }
    width[p] = Math.max(...natural[p].values())
  })

  // ---- encode
  const pages = []
  const multi = []
  const nat = []
  for (let p = 1; p <= PAGES; p++) {
    const out = []
    let g = 0, i = 0
    const extra = []
    for (let l = 1; l <= rows(p); l++) {
      const head = heads[p].get(l)
      if (head) { out.push(head); continue }
      const ws = lines[p].get(l)
      if (!ws) throw new Error(`page ${p} line ${l} is empty`)
      const ratio = natural[p].get(l) / width[p]
      nat.push(ratio)
      out.push(`${ws.length}${p <= 2 || ratio < 0.955 ? 'c' : ''}`)
      for (const w of ws) {
        for (const ch of w.glyphs) if (ch.codePointAt(0) !== SEQUENCE[g++]) throw new Error(`page ${p}: glyph codes are not sequential`)
        if (w.glyphs.length > 1) extra.push(w.glyphs.length === 2 ? `${i}` : `${i}x${w.glyphs.length}`)
        i++
      }
    }
    pages.push(out.join(' '))
    multi.push(extra.join(' '))
  }
  const hist = {}
  for (const r of nat) { const k = r.toFixed(2); hist[k] = (hist[k] ?? 0) + 1 }
  if (process.env.DEBUG) console.log(hist)

  const juzs = JSON.parse(await fs.readFile(path.join(CORPUS, 'juzs.json'), 'utf8'))
  const data = {
    v: 1,
    edition: 'KFGQPC Madani mushaf, Hafs, 15 lines, 1405H (QCF v1)',
    // one string per page, one token per line: s<surah> title, b basmala, <n> items (words + ayah-end marks), <n>c the same but centred
    pages,
    // per page: indexes of items drawn with more than one glyph ("12" = 2 glyphs, "12x3" = 3)
    multi,
    // per page: natural width of its widest line, in hundredths of an em of the page font
    em: width.slice(1).map((w) => Math.round(w * 100)),
    // per surah: words in each ayah
    words: counts.map((c) => c.join(' ')),
    // first ayah of each juz
    juz: juzs.sort((a, b) => a.juz - b.juz).map((j) => {
      const s = Math.min(...Object.keys(j.map).map(Number))
      return `${s}:${j.map[s].split('-')[0]}`
    }),
  }
  await fs.writeFile(path.join(OUT, 'layout.json'), JSON.stringify(data) + '\n')
  console.log(`\nlayout.json: ${words.length} items on ${PAGES} pages, ${(JSON.stringify(data).length / 1024).toFixed(1)} KB`)
}
main().catch((e) => { console.error(e); process.exit(1) })
