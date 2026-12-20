import { describe, expect, it } from 'vitest'
import { bump, countOf, dayKey, defaultSet, effectiveDay, emptyDay, progressKey, resetSet, setSummary, unbump } from '../../components/adhkar/progress'

const k = progressKey('morning', 'three-quls')
describe('web adhkar progress', () => {
  it('bumps up to the target and no further', () => {
    let s = emptyDay('2026-12-20')
    for (let i = 0; i < 5; i++) s = bump(s, '2026-12-20', k, 3)
    expect(countOf(s, '2026-12-20', k)).toBe(3)
  })
  it('undo never goes below zero', () => {
    let s = bump(emptyDay('d1'), 'd1', k, 3)
    s = unbump(unbump(s, 'd1', k), 'd1', k)
    expect(countOf(s, 'd1', k)).toBe(0)
  })
  it('a new day starts from zero', () => {
    const s = bump(emptyDay('2026-12-20'), '2026-12-20', k, 3)
    expect(countOf(s, '2026-12-21', k)).toBe(0)
    expect(bump(s, '2026-12-21', k, 3)).toEqual({ day: '2026-12-21', counts: { [k]: 1 } })
  })
  it('today is the later of stored and clock day', () => {
    expect(effectiveDay('2026-12-21', '2026-12-20')).toBe('2026-12-21')
    expect(effectiveDay('2026-12-19', '2026-12-20')).toBe('2026-12-20')
  })
  it('resets only one set and summarises progress', () => {
    let s = emptyDay('d')
    s = bump(s, 'd', k, 3)
    s = bump(s, 'd', progressKey('evening', 'three-quls'), 3)
    const r = resetSet(s, 'd', 'morning')
    expect(countOf(r, 'd', k)).toBe(0)
    expect(countOf(r, 'd', progressKey('evening', 'three-quls'))).toBe(1)
    const sum = setSummary(s, 'd', 'morning')
    expect(sum.said).toBe(1)
    expect(sum.complete).toBe(false)
  })
  it('picks the default set by hour and formats local day keys', () => {
    expect(defaultSet(7)).toBe('morning')
    expect(defaultSet(16)).toBe('evening')
    expect(dayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05')
  })
})
