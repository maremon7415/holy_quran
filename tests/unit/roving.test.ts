import { describe, expect, it } from 'vitest'
import { nextIndex, rovingTab } from '@/lib/roving'

describe('roving keyboard index', () => {
  it('moves with the arrows, wraps, and jumps with Home / End', () => {
    expect(nextIndex('ArrowRight', 0, 3)).toBe(1)
    expect(nextIndex('ArrowRight', 2, 3)).toBe(0)
    expect(nextIndex('ArrowLeft', 0, 3)).toBe(2)
    expect(nextIndex('ArrowDown', 1, 3)).toBe(2)
    expect(nextIndex('ArrowUp', 0, 3)).toBe(2)
    expect(nextIndex('Home', 2, 3)).toBe(0)
    expect(nextIndex('End', 0, 3)).toBe(2)
    expect(nextIndex('Enter', 0, 3)).toBeNull()
  })
  it('left and right follow the reading direction', () => {
    expect(nextIndex('ArrowLeft', 0, 3, true)).toBe(1)
    expect(nextIndex('ArrowRight', 0, 3, true)).toBe(2)
  })
  it('always leaves one Tab stop', () => {
    expect([0, 1, 2].map((i) => rovingTab(i === 1, i))).toEqual([-1, 0, -1])
    expect([0, 1, 2].map((i) => rovingTab(false, i, true))).toEqual([0, -1, -1])
  })
})
