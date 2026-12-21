import { describe, expect, it } from 'vitest'
import { mapWebPath, resolveIncomingPath } from '../../mobile/src/features/native/web-links'

describe('web path → app route', () => {
  it('maps surah slugs and ayah numbers to numeric ids', () => {
    expect(mapWebPath('/surah/al-baqarah')).toBe('/surah/2')
    expect(mapWebPath('/surah/al-baqarah/255')).toBe('/surah/2?ayah=255')
    expect(mapWebPath('/surah/2/255')).toBe('/surah/2?ayah=255')
    expect(mapWebPath('/surah/al-baqarah/9999')).toBe('/surah/2')
    expect(mapWebPath('/surah/nope')).toBeNull()
    expect(mapWebPath('/2:255')).toBe('/surah/2?ayah=255')
  })

  it('renames routes that differ from the web', () => {
    expect(mapWebPath('/names-of-allah/ar-rahman')).toBe('/names/ar-rahman')
    expect(mapWebPath('/names-of-allah')).toBe('/names')
    expect(mapWebPath('/dua')).toBe('/duas')
    expect(mapWebPath('/dua/morning')).toBe('/duas/morning')
    expect(mapWebPath('/zakat-calculator')).toBe('/zakat')
    expect(mapWebPath('/dhikr')).toBe('/tasbih')
    expect(mapWebPath('/prayer-times/dhaka/2026-12')).toBe('/prayer')
  })

  it('strips locale prefixes and query strings', () => {
    expect(mapWebPath('/bn/surah/yasin?x=1')).toBe(mapWebPath('/surah/yasin'))
    expect(mapWebPath('/bn')).toBe('/')
    expect(mapWebPath('/bn/zakat-calculator')).toBe('/zakat')
  })

  it('maps juz, hadith, learn and topics', () => {
    expect(mapWebPath('/juz/30')).toBe('/juz/30')
    expect(mapWebPath('/juz/31')).toBeNull()
    expect(mapWebPath('/hadith/bukhari/1')).toBe('/hadith/bukhari/1')
    expect(mapWebPath('/hadith/bukhari/book/2/page/3')).toBe('/hadith/bukhari/book/2')
    expect(mapWebPath('/learn/tajweed/izhar')).toBe('/learn/tajweed/izhar')
    expect(mapWebPath('/topics/patience')).toBe('/topics/patience')
    expect(mapWebPath('/qibla')).toBe('/qibla')
  })

  it('maps the guide, keeping the section, step or tick a link points at', () => {
    expect(mapWebPath('/guide')).toBe('/guide')
    expect(mapWebPath('/bn/guide/umrah')).toBe('/guide/umrah')
    expect(mapWebPath('/guide/umrah#problems')).toBe('/guide/umrah?at=problems')
    expect(mapWebPath('/bn/guide/umrah?utm=1#step-tawaf')).toBe('/guide/umrah?at=tawaf')
    expect(mapWebPath('/guide/ihram#tick-pack.towel')).toBe('/guide/ihram?at=pack.towel')
    expect(mapWebPath('/guide/prophets')).toBe('/guide/prophets')
    expect(mapWebPath('/guide/prophets/musa#sea')).toBe('/guide/prophets/musa?at=sea')
    expect(mapWebPath('/guide/Bad Slug')).toBeNull()
  })

  it('maps mushaf pages, opening the book itself for a page that does not exist', () => {
    expect(mapWebPath('/mushaf/50')).toBe('/mushaf/50')
    expect(mapWebPath('/mushaf')).toBe('/mushaf')
    expect(mapWebPath('/mushaf/605')).toBe('/mushaf')
  })

  it('maps the tools the guides link to', () => {
    expect(mapWebPath('/hijri-date')).toBe('/hijri')
    for (const p of ['/masayel', '/events', '/ramadan', '/adhkar', '/plan', '/worship']) expect(mapWebPath(p)).toBe(p)
  })

  it('returns null for unknown or malformed paths', () => {
    expect(mapWebPath('/about')).toBeNull()
    expect(mapWebPath('relative')).toBeNull()
    expect(mapWebPath('/surah/%E0%A4')).toBeNull()
  })
})

describe('incoming system URLs', () => {
  it('maps https links on our domain, falling back to home', () => {
    expect(resolveIncomingPath('https://noorquran.io/names-of-allah/x')).toBe('/names/x')
    expect(resolveIncomingPath('https://www.noorquran.io/about')).toBe('/')
    expect(resolveIncomingPath('https://noorquran.io/guide/umrah?x=1#step-tawaf')).toBe('/guide/umrah?at=tawaf')
    expect(resolveIncomingPath('https://evil.example/surah/2')).toBe('/')
  })

  it('leaves custom-scheme and relative links to the existing handlers', () => {
    expect(resolveIncomingPath('noorquran://surah/2?ayah=255')).toBe('noorquran://surah/2?ayah=255')
    expect(resolveIncomingPath('/prayer')).toBe('/prayer')
  })
})
