import { describe, expect, it } from 'vitest'
import { CARD_THEME_IDS, parseAyahCardParams } from '../../lib/reader/ayah-card-params'
import { chapters } from '../../lib/quran/chapters'

const count = (s: number) => chapters[s - 1]?.versesCount
const parse = (qs: string) => parseAyahCardParams(new URLSearchParams(qs), count)

describe('parseAyahCardParams', () => {
  it('accepts a valid request and applies defaults', () => {
    expect(parse('surah=2&ayah=255')).toEqual({ ok: true, value: { surah: 2, ayah: 255, lang: 'en', theme: 'emerald' } })
  })
  it('accepts every lang and theme', () => {
    for (const lang of ['en', 'bn', 'ar'])
      for (const theme of CARD_THEME_IDS) expect(parse(`surah=1&ayah=1&lang=${lang}&theme=${theme}`)).toMatchObject({ ok: true, value: { lang, theme } })
    expect(CARD_THEME_IDS).toEqual(expect.arrayContaining(['emerald', 'parchment', 'midnight']))
  })
  it('accepts the first and last ayah of the last surah', () => {
    expect(parse('surah=114&ayah=1').ok).toBe(true)
    expect(parse('surah=114&ayah=6').ok).toBe(true)
  })
  it('rejects missing, non-numeric, fractional or out-of-range surah', () => {
    for (const qs of ['ayah=1', 'surah=&ayah=1', 'surah=abc&ayah=1', 'surah=0&ayah=1', 'surah=115&ayah=1', 'surah=2.5&ayah=1', 'surah=-1&ayah=1', 'surah=1e2&ayah=1', 'surah=0002222&ayah=1'])
      expect(parse(qs).ok, qs).toBe(false)
  })
  it('rejects ayah outside the surah', () => {
    for (const qs of ['surah=1', 'surah=1&ayah=0', 'surah=1&ayah=8', 'surah=114&ayah=7', 'surah=1&ayah=x', 'surah=1&ayah=1.5'])
      expect(parse(qs).ok, qs).toBe(false)
    const r = parse('surah=1&ayah=8')
    expect(r.ok === false && r.error).toContain('1 to 7')
  })
  it('rejects unknown lang and theme', () => {
    expect(parse('surah=1&ayah=1&lang=fr').ok).toBe(false)
    expect(parse('surah=1&ayah=1&lang=EN').ok).toBe(false)
    expect(parse('surah=1&ayah=1&theme=neon').ok).toBe(false)
    expect(parse('surah=1&ayah=1&theme=__proto__').ok).toBe(false)
  })
})
