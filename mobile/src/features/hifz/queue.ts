/** Pure review-queue helpers for the hifz session (unit-tested from the repo root). */
import { dueCards, interleave, review, type Card, type Grade } from '../../../../lib/hifz/srs'

export type SessionMode = 'review' | 'learn'

/** Due cards, interleaved across surahs, capped. */
export function buildReviewQueue(cards: Record<string, Card>, now: number, limit = 20): string[] {
  return interleave(dueCards(cards, now))
    .slice(0, limit)
    .map((c) => c.key)
}

/** keys for a contiguous ayah range (learn mode) */
export function rangeKeys(surah: number, from: number, to: number): string[] {
  const out: string[] = []
  for (let a = from; a <= to; a++) out.push(`${surah}:${a}`)
  return out
}

/** "Again" cards come back once at the end of the session. */
export function requeue(queue: string[], index: number, grade: Grade, seenAgain: Set<string>): string[] {
  const key = queue[index]
  if (grade !== 0 || seenAgain.has(key)) return queue
  seenAgain.add(key)
  return [...queue, key]
}

/** Fade level (0..100) at which a session starts: learning shows the verse, reviewing hides it. */
export const startFade = (mode: SessionMode) => (mode === 'learn' ? 0 : 100)

export interface Tally {
  again: number
  hard: number
  good: number
  easy: number
}
export const emptyTally = (): Tally => ({ again: 0, hard: 0, good: 0, easy: 0 })
export const bump = (t: Tally, g: Grade): Tally => ({ ...t, [(['again', 'hard', 'good', 'easy'] as const)[g]]: t[(['again', 'hard', 'good', 'easy'] as const)[g]] + 1 })
export const tallyTotal = (t: Tally) => t.again + t.hard + t.good + t.easy
/** share of answers that were not "again" */
export const recallRate = (t: Tally) => (tallyTotal(t) ? (t.hard + t.good + t.easy) / tallyTotal(t) : 0)

/** earliest next due among cards after grading (for "see you in…") */
export function nextDue(cards: Record<string, Card>, now: number): number | null {
  let best: number | null = null
  for (const c of Object.values(cards)) if (c.due > now && (best == null || c.due < best)) best = c.due
  return best
}

export { review }
