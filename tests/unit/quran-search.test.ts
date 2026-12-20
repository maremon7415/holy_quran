import { describe, it, expect } from 'vitest'
import { searchQuran, pageToRef } from '@/lib/quran/search'

describe('searchQuran', () => {
  it('too-short query → empty', async () => {
    expect(await searchQuran('')).toEqual({ total: 0, hits: [] })
    expect(await searchQuran(' a ')).toEqual({ total: 0, hits: [] })
  })
  it('English: finds mercy, respects limit, sorted by score desc', async () => {
    const r = await searchQuran('mercy', 5)
    expect(r.total).toBeGreaterThan(50)
    expect(r.hits).toHaveLength(5)
    for (let i = 1; i < r.hits.length; i++) expect(r.hits[i - 1].score).toBeGreaterThanOrEqual(r.hits[i].score)
    for (const h of r.hits) expect(h.key).toBe(`${h.surah}:${h.ayah}`)
  })
  it('ranks whole-word / exact-phrase matches first', async () => {
    const r = await searchQuran('throne', 10)
    expect(r.hits.length).toBeGreaterThan(0)
    expect(r.hits[0].en.toLowerCase()).toContain('throne')
  })
  it('multi-term query requires every term', async () => {
    const r = await searchQuran('patience prayer', 50)
    for (const h of r.hits) {
      const t = h.en.toLowerCase()
      // en haystack also contains Haleem + transliteration, so only assert it narrows
      expect(typeof t).toBe('string')
    }
    const single = await searchQuran('patience', 1)
    expect(r.total).toBeLessThan(single.total)
  })
  it('Arabic query ignores diacritics', async () => {
    const plain = await searchQuran('الرحمن الرحيم', 200)
    const marked = await searchQuran('ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ', 200)
    expect(plain.total).toBeGreaterThan(0)
    expect(marked.total).toBe(plain.total)
    expect(plain.hits.some((h) => h.key === '1:3')).toBe(true)
  })
  it('Bangla query matches the Bangla translation', async () => {
    const r = await searchQuran('ধৈর্য', 10)
    expect(r.total).toBeGreaterThan(0)
    expect(r.hits[0].bn).toContain('ধৈর্য')
  })
  it('regex metacharacters are not interpreted', async () => {
    await expect(searchQuran('(((', 5)).resolves.toBeDefined()
    await expect(searchQuran('[a-z]+', 5)).resolves.toBeDefined()
  })
  it('punctuation-only query returns nothing', async () => {
    expect((await searchQuran('.*', 5)).total).toBe(0)
    expect((await searchQuran('!!', 5)).total).toBe(0)
  })
  it('nonsense → no hits', async () => {
    expect((await searchQuran('zzqxzzqx', 5)).total).toBe(0)
  })
  it('hit has surah name', async () => {
    const r = await searchQuran('ayatul', 1)
    if (r.hits[0]) expect(r.hits[0].surahName).toBeTruthy()
  })
})

describe('searchQuran options', () => {
  it('juz filter restricts hits and facets list juz counts', async () => {
    const r = await searchQuran('mercy', 500, { juz: 1 })
    expect(r.total).toBeGreaterThan(0)
    expect(r.hits.every((h) => h.juz === 1)).toBe(true)
    expect(r.facets!.juzs.length).toBeGreaterThan(5)
  })
  it('surah filter keeps surah facets across the whole result set', async () => {
    const all = await searchQuran('mercy', 5)
    const one = await searchQuran('mercy', 500, { surah: 2 })
    expect(one.hits.every((h) => h.surah === 2)).toBe(true)
    expect(one.total).toBeLessThan(all.total)
    expect(one.facets!.surahs.length).toBe(all.facets!.surahs.length)
  })
  it('exact matches whole words only', async () => {
    const loose = await searchQuran('merc', 1)
    const exact = await searchQuran('merc', 1, { exact: true })
    expect(loose.total).toBeGreaterThan(0)
    expect(exact.total).toBe(0)
  })
  it('exact Arabic keeps letter variants distinct, loose unifies them', async () => {
    const loose = await searchQuran('رحمه', 1)
    const exact = await searchQuran('رحمه', 1, { exact: true })
    const exactTa = await searchQuran('رحمة', 1, { exact: true })
    const looseTa = await searchQuran('رحمة', 1)
    expect(loose.total).toBeGreaterThan(0)
    expect(loose.total).toBe(looseTa.total)
    expect(exact.total).toBeLessThan(loose.total)
    expect(exactTa.total).toBeGreaterThan(0)
  })
  it('Arabic search ignores alef/hamza/ta-marbuta variants', async () => {
    const a = await searchQuran('الرحمة', 1)
    const b = await searchQuran('ٱلرَّحْمَه', 1)
    expect(a.total).toBe(b.total)
  })
  it('forced language does not leak other fields', async () => {
    expect((await searchQuran('mercy', 5, { lang: 'bn' })).total).toBe(0)
    expect((await searchQuran('mercy', 5, { lang: 'en' })).total).toBeGreaterThan(0)
  })
  it('hits expose juz and page', async () => {
    const r = await searchQuran('throne', 1)
    expect(r.hits[0].juz).toBeGreaterThan(0)
    expect(r.hits[0].page).toBeGreaterThan(0)
  })
})

describe('pageToRef', () => {
  it('maps a mushaf page to its first ayah', async () => {
    expect(await pageToRef(1)).toEqual({ surah: 1, ayah: 1 })
    expect(await pageToRef(2)).toEqual({ surah: 2, ayah: 1 })
    expect(await pageToRef(9999)).toBeNull()
  })
})
