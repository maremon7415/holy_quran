#!/usr/bin/env node
// Re-checks every source of the Muslim guide (data/guide/**):
//  1. each hadith cited is registered in data/guide/hadith.ts, and each registered hadith is cited;
//  2. the numbered hadith contains the registered Arabic words, and its al-Albani grade and `disputed` flag match the corpus
//     (github.com/fawazahmed0/hadith-api, the same source and cache as scripts/verify-learn-sources.mjs; Muslim by Abdul Baqi number);
//  3. the Arabic of each hadith dua really occurs in a hadith it cites;
//  4. each Quran reference exists in data/quran.
// Usage: node --experimental-strip-types scripts/check-guide-refs.mjs
import fs from 'node:fs'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// the data files use extensionless imports, as the bundlers expect
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && ctx.parentURL && !path.extname(spec)) {
      const file = path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec) + '.ts'
      if (fs.existsSync(file)) return { url: pathToFileURL(file).href, shortCircuit: true }
    }
    return next(spec, ctx)
  },
})
const load = (f) => import(pathToFileURL(path.join(root, f)).href)
const { guides, prophets, guideDuas, siteDuas } = await load('data/guide/index.ts')
const { duas } = await load('data/content/duas.ts')
const { guideHadith } = await load('data/guide/hadith.ts')

const cacheDir = path.join(root, 'scripts', '.cache', 'hadith')
fs.mkdirSync(cacheDir, { recursive: true })
async function edition(book) {
  const f = path.join(cacheDir, `ara-${book}.json`)
  if (!fs.existsSync(f)) {
    const res = await fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${book}.min.json`)
    if (!res.ok) throw new Error(`download ${book}: ${res.status}`)
    fs.writeFileSync(f, await res.text())
  }
  return JSON.parse(fs.readFileSync(f, 'utf8')).hadiths
}
const norm = (s) => s
  .replace(/<[^>]+>/g, ' ')
  .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
  .replace(/[^\u0621-\u064a\u0671 ]/g, ' ')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/\s+/g, ' ').trim()

/** باسم and بسم are two spellings of the same words */
const words = (s) => norm(s).replace(/(^| )باسم(?= )/g, '$1بسم')
const problems = []
const fail = (m) => problems.push(m)

/* collect every ref; `quran` fields and `quran` blocks hold plain "2:255" refs */
const hadithRefs = new Map(), quranRefs = new Map()
const add = (map, ref, where) => map.set(ref, [...(map.get(ref) ?? []), where])
const walk = (v, where) => {
  if (Array.isArray(v)) return v.forEach((x) => walk(x, where))
  if (!v || typeof v !== 'object') return
  for (const [k, x] of Object.entries(v)) {
    if (k === 'refs' && v.t === 'quran') x.forEach((r) => add(quranRefs, r, where))
    else if (k === 'refs') x.forEach((r) => (r.startsWith('q:') ? add(quranRefs, r.slice(2), where) : add(hadithRefs, r, where)))
    else if (k === 'quran') [x].flat().forEach((r) => add(quranRefs, r, where))
    else walk(x, where)
  }
}
guides.forEach((g) => walk(g, g.slug))
prophets.forEach((p) => walk(p, `prophets/${p.slug}`))
guideDuas.forEach((d) => walk(d, `dua ${d.id}`))
walk(siteDuas, 'reused dua')

/* 4. Quran */
const sizes = {}
for (const [ref, where] of quranRefs) {
  const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(ref)
  if (!m) { fail(`malformed Quran ref ${ref} in ${where[0]}`); continue }
  const [s, a, b] = [Number(m[1]), Number(m[2]), Number(m[3] ?? m[2])]
  const file = path.join(root, 'data/quran/surah', `${s}.json`)
  if (!fs.existsSync(file)) { fail(`no surah ${s} (${where[0]})`); continue }
  sizes[s] ??= JSON.parse(fs.readFileSync(file, 'utf8')).length
  if (a < 1 || b < a || b > sizes[s]) fail(`Quran ref ${ref} is out of range (${where[0]})`)
}

/* 1 and 2. hadith */
const registry = new Map(guideHadith.map((h) => [h.id, h]))
if (registry.size !== guideHadith.length) fail('duplicate ids in data/guide/hadith.ts')
for (const [ref, where] of hadithRefs) if (!registry.has(ref)) fail(`${ref} is cited in ${where[0]} but not registered`)
const books = {}, counts = {}
const variants = async (id) => {
  const [book, n] = id.split(':')
  const all = (books[book] ??= await edition(book))
  return all.filter((h) => Math.floor(book === 'muslim' ? parseFloat(h.arabicnumber) : h.hadithnumber) === Number(n))
}
for (const h of guideHadith) {
  const book = h.id.split(':')[0]
  if (!hadithRefs.has(h.id)) fail(`${h.id} is registered but never cited`)
  const cand = await variants(h.id)
  const must = h.must.map(norm)
  if (!must.length || must.some((m) => !m)) fail(`${h.id} has no words to check`)
  if (!cand.some((c) => must.every((m) => norm(c.text).includes(m)))) {
    const found = books[book].filter((c) => must.every((m) => norm(c.text).includes(m))).map((c) => (book === 'muslim' ? c.arabicnumber : c.hadithnumber))
    fail(`${h.id} does not contain its words; hadith that do: ${found.slice(0, 6).join(', ') || 'none'}`)
    continue
  }
  if (['abudawud', 'tirmidhi', 'nasai', 'ibnmajah'].includes(book)) {
    const grades = cand[0].grades ?? []
    const albani = grades.find((g) => /Albani/.test(g.name))?.grade ?? ''
    const grade = /^Hasan(?! Sahih)/.test(albani) ? 'hasan' : /Sahih/.test(albani) ? 'sahih' : `not accepted (${albani || 'no grade'})`
    if (grade !== h.grade) fail(`${h.id} is graded ${grade}, registered as ${h.grade}`)
    if (grades.some((g) => /daif|weak|munkar/i.test(g.grade)) !== !!h.disputed) fail(`${h.id}: the disputed flag does not match the corpus`)
  }
  counts[book] = (counts[book] ?? 0) + 1
}

/* 3. dua Arabic */
let duaChecked = 0
const reused = Object.entries(siteDuas).map(([slug, x]) => {
  const d = duas.find((y) => y.slug === slug)
  if (!d) fail(`no /dua entry ${slug}`)
  return { id: slug, ar: d?.ar?.replace(/\([^)]*\)/g, ''), refs: x.refs }
})
for (const d of [...guideDuas, ...reused]) {
  if (!d.ar) continue
  const refs = d.refs.filter((r) => !r.startsWith('q:'))
  if (!refs.length) { console.log(`note: dua ${d.id} rests on a Companion report outside the corpus, not checked`); continue }
  const texts = (await Promise.all(refs.map(variants))).flat().map((c) => words(c.text))
  // clause by clause: narrators' asides ("or he said ...") stand between some clauses in the hadith text
  const parts = d.ar.split(/[،.…\n]/).map(words).filter(Boolean)
  const missing = parts.filter((p) => !texts.some((t) => t.includes(p)))
  if (missing.length) fail(`dua ${d.id}: clause not found in ${refs.join(', ')}: ${missing.join(' / ').slice(0, 160)}`)
  duaChecked++
}

const uses = [...hadithRefs.values()].reduce((n, w) => n + w.length, 0), quses = [...quranRefs.values()].reduce((n, w) => n + w.length, 0)
console.log(`${guides.length} guides, ${prophets.length} prophets`)
console.log(`hadith: ${registry.size} verified, cited ${uses} times (${Object.entries(counts).map(([b, n]) => `${b} ${n}`).join(', ')})`)
console.log(`Quran: ${quranRefs.size} passages in range, cited ${quses} times; duas checked against their hadith: ${duaChecked}`)
if (problems.length) { console.error(`\n${problems.length} problems\n` + problems.map((p) => `✗ ${p}`).join('\n')); process.exit(1) }
console.log('all references resolve')
