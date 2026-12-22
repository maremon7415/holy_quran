/** Checklist progress. Pure state functions; each platform keeps the state in its own device storage under `noor-guide`. */

/** guide slug → ticked id → when it was ticked (ms). An id is a step id, or `list.item` for checklist items (see `tickables`). */
export type GuideTicks = Record<string, Record<string, number>>

export const toggleTick = (ticks: GuideTicks, slug: string, id: string, now: number): GuideTicks => {
  const own = { ...ticks[slug] }
  if (own[id]) delete own[id]
  else own[id] = now
  const next = { ...ticks, [slug]: own }
  if (!Object.keys(own).length) delete next[slug]
  return next
}

export const clearTicks = (ticks: GuideTicks, slug: string): GuideTicks => {
  const next = { ...ticks }
  delete next[slug]
  return next
}

/** Ids that no longer exist in the guide are ignored, so a changed guide never shows more than 100%. */
export function progressOf(ticks: GuideTicks, slug: string, ids: string[]): { done: number; total: number; next?: string } {
  const own = ticks[slug] ?? {}
  return { done: ids.filter((id) => own[id]).length, total: ids.length, next: ids.find((id) => !own[id]) }
}

/** Accept only well-formed data from storage or a backup. */
export function normalizeTicks(raw: unknown): GuideTicks {
  const out: GuideTicks = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [slug, own] of Object.entries(raw)) {
    if (!/^[a-z0-9-]+$/.test(slug) || !own || typeof own !== 'object' || Array.isArray(own)) continue
    const clean = Object.fromEntries(Object.entries(own).filter(([id, at]) => /^[a-z0-9.-]+$/.test(id) && typeof at === 'number' && Number.isFinite(at) && at > 0)) as Record<string, number>
    if (Object.keys(clean).length) out[slug] = clean
  }
  return out
}
