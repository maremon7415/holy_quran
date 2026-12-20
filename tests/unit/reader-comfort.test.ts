import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  clampLineSpacing,
  effectiveComfort,
  migrateReaderState,
  snapFontSize,
  LINE_SPACING_MAX,
  LINE_SPACING_MIN,
} from '@/lib/reader/comfort'

describe('line spacing', () => {
  it('clamps, snaps to 0.1 and falls back to 1 for junk', () => {
    expect(clampLineSpacing(1.23)).toBe(1.2)
    expect(clampLineSpacing(0.2)).toBe(LINE_SPACING_MIN)
    expect(clampLineSpacing(9)).toBe(LINE_SPACING_MAX)
    for (const bad of [undefined, null, NaN, Infinity, '1.4', {}]) expect(clampLineSpacing(bad)).toBe(1)
  })
})

describe('effectiveComfort', () => {
  it('is the identity with defaults', () => {
    expect(effectiveComfort({ arabicSize: 34, transSize: 17 })).toEqual({ arabicSize: 34, transSize: 17, lineScale: 1 })
  })
  it('easy-read enlarges the translation, a little Arabic, and adds spacing', () => {
    const c = effectiveComfort({ arabicSize: 34, transSize: 17, lineSpacing: 1.2, easyRead: true })
    expect(c.transSize).toBe(21)
    expect(c.arabicSize).toBe(37)
    expect(c.lineScale).toBe(1.4)
  })
  it('caps easy-read so extremes stay usable', () => {
    const c = effectiveComfort({ arabicSize: 64, transSize: 28, lineSpacing: 1.6, easyRead: true })
    expect(c.transSize).toBe(34)
    expect(c.arabicSize).toBe(64)
    expect(c.lineScale).toBe(1.8)
  })
})

describe('snapFontSize (pinch)', () => {
  it('snaps to the step and clamps to the range', () => {
    expect(snapFontSize(35.3, 22, 56, 2)).toBe(36)
    expect(snapFontSize(500, 22, 56, 2)).toBe(56)
    expect(snapFontSize(1, 22, 56, 2)).toBe(22)
    expect(snapFontSize(NaN, 22, 56)).toBe(22)
  })
})

describe('migrateReaderState', () => {
  it('adds defaults to v1 state and keeps everything else', () => {
    const out = migrateReaderState({ arabicSize: 40, tajweed: true, futureField: 'x' })
    expect(out).toEqual({ arabicSize: 40, tajweed: true, futureField: 'x' })
  })
  it('repairs bad values and tolerates a missing state', () => {
    expect(migrateReaderState({ lineSpacing: 'wide', easyRead: 'yes' })).toMatchObject({ lineSpacing: 1, easyRead: false })
    expect(migrateReaderState(undefined)).toEqual({})
  })
})

describe('useReader store', () => {
  beforeEach(() => {
    vi.resetModules()
    const mem = new Map<string, string>()
    const ls = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    }
    vi.stubGlobal('localStorage', ls)
    vi.stubGlobal('window', { localStorage: ls })
  })

  it('has comfort defaults', async () => {
    const { defaultReaderPrefs, useReader } = await import('@/lib/stores/reader')
    // absent on purpose so upgrading doesn't change the synced hash; consumers default via ?? / clamp
    expect(defaultReaderPrefs.lineSpacing).toBeUndefined()
    expect(defaultReaderPrefs.easyRead).toBeUndefined()
    expect(useReader.getState().lineSpacing).toBeUndefined()
  })

  it('hydrates a v1 payload without adding the new fields (synced hash stays the same)', async () => {
    localStorage.setItem('noor-reader', JSON.stringify({ state: { arabicSize: 40, transSize: 20, showBn: false }, version: 1 }))
    const { useReader } = await import('@/lib/stores/reader')
    await useReader.persist.rehydrate()
    const s = useReader.getState()
    expect(s.arabicSize).toBe(40)
    expect(s.showBn).toBe(false)
    expect(s.lineSpacing).toBeUndefined()
    expect(s.easyRead).toBeUndefined()
    expect(effectiveComfort(s).lineScale).toBe(1)
    expect(typeof s.set).toBe('function')
  })

  it('keeps stored comfort values and survives a partial sync merge', async () => {
    localStorage.setItem('noor-reader', JSON.stringify({ state: { lineSpacing: 1.4, easyRead: true }, version: 2 }))
    const { useReader } = await import('@/lib/stores/reader')
    await useReader.persist.rehydrate()
    expect(useReader.getState()).toMatchObject({ lineSpacing: 1.4, easyRead: true })
    // an older device syncs state without the new fields: setState merges, so they stay
    useReader.setState({ arabicSize: 30 })
    expect(useReader.getState()).toMatchObject({ lineSpacing: 1.4, easyRead: true, arabicSize: 30 })
  })

  it('applies --line-scale and easy-read sizes to the document', async () => {
    const style = new Map<string, string>()
    const dataset: Record<string, string> = {}
    vi.stubGlobal('document', { documentElement: { dataset, style: { setProperty: (k: string, v: string) => style.set(k, v) }, classList: { toggle: () => {} } } })
    const { applyReaderPrefsToDocument, defaultReaderPrefs } = await import('@/lib/stores/reader')
    applyReaderPrefsToDocument({ ...defaultReaderPrefs, lineSpacing: 1.2, easyRead: true })
    expect(style.get('--line-scale')).toBe('1.4')
    expect(style.get('--trans-size')).toBe('21px')
    expect(dataset.easyRead).toBe('1')
    applyReaderPrefsToDocument({ ...defaultReaderPrefs })
    expect(style.get('--line-scale')).toBe('1')
    expect(style.get('--trans-size')).toBe('17px')
  })
})
