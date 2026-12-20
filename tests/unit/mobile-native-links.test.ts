import { describe, expect, it } from 'vitest'
import { ayahUrl, ayahValid, hrefToRoute, parseAppHref, planUrl, prayerUrl, qiblaUrl, surahValid } from '../../mobile/src/features/native/links'

describe('deep links', () => {
  it('builds the URLs widgets and the Live Activity open', () => {
    expect(ayahUrl(2, 255)).toBe('noorquran://surah/2?ayah=255')
    expect(ayahUrl(36)).toBe('noorquran://surah/36')
    expect(prayerUrl()).toBe('noorquran://prayer')
    expect(qiblaUrl()).toBe('noorquran://qibla')
    expect(planUrl()).toBe('noorquran://plan')
    expect(parseAppHref(planUrl())).toBe('/plan')
  })

  it('validates against the real shape of the Quran', () => {
    expect(surahValid(1)).toBe(true)
    expect(surahValid(114)).toBe(true)
    expect(surahValid(0)).toBe(false)
    expect(surahValid(115)).toBe(false)
    expect(surahValid(2.5)).toBe(false)
    expect(ayahValid(2, 286)).toBe(true)
    expect(ayahValid(2, 287)).toBe(false)
    expect(ayahValid(1, 7)).toBe(true)
    expect(ayahValid(1, 8)).toBe(false)
  })

  it('parses app links in every shape we emit', () => {
    expect(parseAppHref('noorquran://surah/2?ayah=255')).toBe('/surah/2?ayah=255')
    expect(parseAppHref('noorquran:///surah/2')).toBe('/surah/2')
    expect(parseAppHref('/surah/18/10')).toBe('/surah/18?ayah=10')
    expect(parseAppHref('surah/36')).toBe('/surah/36')
    expect(parseAppHref('noorquran://qibla')).toBe('/qibla')
    expect(parseAppHref('/tasbih')).toBe('/tasbih')
    expect(parseAppHref('/PRAYER')).toBe('/prayer')
  })

  it('drops a bad ayah but keeps the surah', () => {
    expect(parseAppHref('/surah/1?ayah=99')).toBe('/surah/1')
    expect(parseAppHref('/surah/1?ayah=abc')).toBe('/surah/1')
  })

  it('rejects anything outside the allow-list', () => {
    expect(parseAppHref('https://evil.example/surah/2')).toBeNull()
    expect(parseAppHref('javascript:alert(1)')).toBeNull()
    expect(parseAppHref('/surah/0')).toBeNull()
    expect(parseAppHref('/surah/200')).toBeNull()
    expect(parseAppHref('/settings/danger')).toBeNull()
    expect(parseAppHref('')).toBeNull()
    expect(parseAppHref(null)).toBeNull()
    expect(parseAppHref(undefined)).toBeNull()
  })

  it('turns hrefs into router objects', () => {
    expect(hrefToRoute('/surah/2?ayah=255')).toEqual({ pathname: '/surah/[id]', params: { id: '2', ayah: '255' } })
    expect(hrefToRoute('/surah/36')).toEqual({ pathname: '/surah/[id]', params: { id: '36' } })
    expect(hrefToRoute('/qibla')).toEqual({ pathname: '/qibla', params: {} })
  })
})
