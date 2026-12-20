import { describe, expect, it } from 'vitest'
import { MIN_FREE_BYTES, dlKey, formatBytes, fraction, hasRoom, missingSurahs, parseDlKey, totalBytes, totalsByReciter, type DownloadIndex } from '../../mobile/src/features/downloads/model'

const MB = 1024 * 1024
const index: DownloadIndex = {
  [dlKey(7, 1)]: { reciterId: 7, surah: 1, bytes: 1 * MB, at: 1 },
  [dlKey(7, 36)]: { reciterId: 7, surah: 36, bytes: 12 * MB, at: 2 },
  [dlKey(7, 2)]: { reciterId: 7, surah: 2, bytes: 100 * MB, at: 3 },
  [dlKey(3, 112)]: { reciterId: 3, surah: 112, bytes: 0.5 * MB, at: 4 },
}

describe('download keys', () => {
  it('round-trips and rejects junk', () => {
    expect(parseDlKey(dlKey(7, 36))).toEqual({ reciterId: 7, surah: 36 })
    expect(parseDlKey('7:0')).toBeNull()
    expect(parseDlKey('7:115')).toBeNull()
    expect(parseDlKey('x:1')).toBeNull()
  })
})

describe('totals', () => {
  it('groups by reciter, biggest collection first, surahs ascending', () => {
    const t = totalsByReciter(index)
    expect(t.map((x) => x.reciterId)).toEqual([7, 3])
    expect(t[0]).toMatchObject({ count: 3, bytes: 113 * MB, surahs: [1, 2, 36] })
    expect(totalBytes(index)).toBe(113.5 * MB)
  })
  it('lists what is still missing, skipping in-flight downloads', () => {
    const miss = missingSurahs(index, 7, [dlKey(7, 3)])
    expect(miss).toHaveLength(110)
    expect(miss.slice(0, 3)).toEqual([4, 5, 6])
    expect(missingSurahs(index, 3)).toHaveLength(113)
  })
})

describe('space + formatting', () => {
  it('keeps a free-space margin and never blocks on unknown free space', () => {
    expect(hasRoom(MIN_FREE_BYTES + 10 * MB, 10 * MB)).toBe(true)
    expect(hasRoom(MIN_FREE_BYTES + 5 * MB, 10 * MB)).toBe(false)
    expect(hasRoom(0, 10 * MB)).toBe(true)
    expect(hasRoom(NaN, 10 * MB)).toBe(true)
  })
  it('formats sizes', () => {
    expect(formatBytes(500)).toBe('1 KB')
    expect(formatBytes(12.34 * MB)).toBe('12.3 MB')
    expect(formatBytes(512 * MB)).toBe('512 MB')
    expect(formatBytes(1.5 * 1024 * MB)).toBe('1.50 GB')
  })
  it('computes progress, null when the size is unknown', () => {
    expect(fraction(50, 100)).toBe(0.5)
    expect(fraction(150, 100)).toBe(1)
    expect(fraction(10, -1)).toBeNull()
  })
})
