import { describe, it, expect } from 'vitest'
import { activityMap, heatGrid, levelFor, liveStreak, memorisedSurahs, surahMemory, versesToday } from '../../mobile/src/features/journey/stats'
import { buildReviewQueue, rangeKeys, requeue, bump, emptyTally, recallRate, nextDue } from '../../mobile/src/features/hifz/queue'
import { newCard, review, dateStr, DAY } from '../../lib/hifz/srs'

const NOW = new Date('2026-06-15T10:00:00').getTime()

describe('mobile journey stats', () => {
  it('merges reading history and hifz log', () => {
    const m = activityMap([{ date: '2026-06-15', versesRead: 5 }], { '2026-06-15': { learned: 2, reviewed: 1 }, '2026-06-14': { learned: 0, reviewed: 4 } })
    expect(m['2026-06-15']).toBe(8)
    expect(m['2026-06-14']).toBe(4)
  })
  it('counts verses today', () => {
    expect(versesToday([{ date: '2026-06-15', versesRead: 3 }], '2026-06-15')).toBe(3)
    expect(versesToday([], '2026-06-15')).toBe(0)
  })
  it('keeps a streak alive only today or yesterday', () => {
    expect(liveStreak(dateStr(NOW), 5, NOW)).toBe(5)
    expect(liveStreak(dateStr(NOW - DAY), 5, NOW)).toBe(5)
    expect(liveStreak(dateStr(NOW - 3 * DAY), 5, NOW)).toBe(0)
    expect(liveStreak(null, 5, NOW)).toBe(0)
  })
  it('buckets levels', () => {
    expect([0, 1, 5, 10, 20].map(levelFor)).toEqual([0, 1, 2, 3, 4])
  })
  it('builds a 12-week grid ending this week', () => {
    const g = heatGrid({ '2026-06-15': 25 }, 12, NOW)
    expect(g.cells).toHaveLength(84)
    expect(g.cells.filter((c) => !c.future).at(-1)?.date).toBe('2026-06-15')
    expect(g.total).toBe(25)
    expect(g.activeDays).toBe(1)
    expect(g.cells.find((c) => c.date === '2026-06-15')?.level).toBe(4)
    expect(g.cells.every((c) => c.row >= 0 && c.row < 7 && c.col < 12)).toBe(true)
  })
  it('detects memorised surahs and per-surah memory', () => {
    const cards = { '1:1': review(newCard('1:1', NOW), 2, NOW), '1:2': review(newCard('1:2', NOW), 2, NOW), '2:1': newCard('2:1', NOW) }
    const counts = [2, 286]
    expect(memorisedSurahs(cards, counts)).toEqual([1])
    const sm = surahMemory(cards, counts, NOW)
    expect(sm.find((x) => x.surah === 2)).toMatchObject({ known: 0, learning: 1, due: 1 })
  })
})

describe('mobile hifz queue', () => {
  it('queues due cards interleaved and limited', () => {
    const cards = { '1:1': newCard('1:1', NOW - 5), '1:2': newCard('1:2', NOW - 4), '2:1': newCard('2:1', NOW - 3), '3:1': { ...newCard('3:1', NOW), due: NOW + DAY } }
    const q = buildReviewQueue(cards, NOW, 3)
    expect(q).toHaveLength(3)
    expect(q).not.toContain('3:1')
    expect(q[0].split(':')[0]).not.toBe(q[1].split(':')[0])
  })
  it('requeues an Again card once', () => {
    const seen = new Set<string>()
    let q = ['1:1', '1:2']
    q = requeue(q, 0, 0, seen)
    expect(q).toEqual(['1:1', '1:2', '1:1'])
    q = requeue(q, 2, 0, seen)
    expect(q).toHaveLength(3)
    expect(requeue(q, 1, 2, seen)).toHaveLength(3)
  })
  it('range keys, tally, next due', () => {
    expect(rangeKeys(112, 1, 3)).toEqual(['112:1', '112:2', '112:3'])
    let t = emptyTally()
    t = bump(bump(bump(t, 0), 2), 3)
    expect(t).toEqual({ again: 1, hard: 0, good: 1, easy: 1 })
    expect(recallRate(t)).toBeCloseTo(2 / 3)
    expect(nextDue({ a: { ...newCard('a', NOW), due: NOW + 5 }, b: { ...newCard('b', NOW), due: NOW + 2 } }, NOW)).toBe(NOW + 2)
  })
})
