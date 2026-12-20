'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useAppStore } from '@/lib/store'
import { dateStr } from '@/lib/hifz/srs'
import { TOTAL_AYAHS } from '@/lib/plans/quran'
import { clampDays } from '@/lib/plans/schedule'
import { normalizePlan, type Plan, type PlanPreset } from '@/lib/plans/plan'
import { newPlan } from '@/lib/plans/presets'
import { advanceFromReading, type ReadingSnapshot } from '@/lib/plans/progress'

interface PlansStore {
  plans: Plan[]
  activeId: string | null
  /** starts a plan; the previous unfinished active plan is archived */
  create: (input: { preset: PlanPreset; start?: string; endDate?: string }) => string
  /** manual check-off: everything before `ord` is read (never lowers progress) */
  checkOff: (id: string, ord: number) => void
  /** explicitly set the position, also backwards (used by "I'm at…") */
  setPosition: (id: string, ord: number) => void
  /** apply the reader's recorded progress to every active plan */
  syncReading: (snap: ReadingSnapshot) => void
  extend: (id: string, days: number) => void
  archive: (id: string) => void
  restore: (id: string) => void
  remove: (id: string) => void
  setActive: (id: string) => void
}

const withProgress = (p: Plan, ord: number, today = dateStr()): Plan => {
  const doneOrd = Math.max(0, Math.min(TOTAL_AYAHS, Math.round(ord)))
  return {
    ...p,
    doneOrd,
    log: { ...p.log, [today]: doneOrd },
    finishedAt: doneOrd >= TOTAL_AYAHS ? p.finishedAt ?? new Date().toISOString() : null,
  }
}

/** ms of the plan's start day (local midnight) — reading before it does not count */
export const planStartMs = (p: Pick<Plan, 'start'>) => new Date(`${p.start}T00:00:00`).getTime()

export const usePlans = create<PlansStore>()(
  persist(
    (set, get) => ({
      plans: [],
      activeId: null,
      create: ({ preset, start, endDate }) => {
        const id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
        const p = newPlan({ id, preset, today: dateStr(), start, endDate, nowIso: new Date().toISOString() })
        const { plans, activeId } = get()
        const nowIso = new Date().toISOString()
        set({ plans: [...plans.map((x) => (x.id === activeId && !x.finishedAt ? { ...x, archived: true, flagAt: nowIso } : x)), p], activeId: id })
        return id
      },
      checkOff: (id, ord) => set({ plans: get().plans.map((p) => (p.id === id && ord > p.doneOrd ? withProgress(p, ord) : p)) }),
      setPosition: (id, ord) => set({ plans: get().plans.map((p) => (p.id === id ? { ...withProgress(p, ord), positionSetAt: new Date().toISOString() } : p)) }),
      syncReading: (snap) => {
        let changed = false
        const plans = get().plans.map((p) => {
          if (p.archived || p.finishedAt) return p
          const next = advanceFromReading(p.doneOrd, planStartMs(p), snap)
          if (next <= p.doneOrd) return p
          changed = true
          return withProgress(p, next)
        })
        if (changed) set({ plans })
      },
      extend: (id, days) => set({ plans: get().plans.map((p) => (p.id === id ? { ...p, days: clampDays(p.days + Math.max(1, Math.round(days))) } : p)) }),
      archive: (id) => set({ plans: get().plans.map((p) => (p.id === id ? { ...p, archived: true, flagAt: new Date().toISOString() } : p)), activeId: get().activeId === id ? null : get().activeId }),
      restore: (id) => set({ plans: get().plans.map((p) => (p.id === id ? { ...p, archived: undefined, flagAt: new Date().toISOString() } : p)), activeId: id }),
      remove: (id) => set({ plans: get().plans.filter((p) => p.id !== id), activeId: get().activeId === id ? null : get().activeId }),
      setActive: (id) => set({ activeId: id }),
    }),
    {
      name: 'noor-plans',
      version: 1,
      // tolerate anything an older / newer build or a restored backup left behind
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as { plans?: unknown; activeId?: unknown }
        const today = dateStr()
        const plans = (Array.isArray(p.plans) ? p.plans : []).map((x) => normalizePlan(x, today)).filter((x): x is Plan => !!x)
        const activeId = typeof p.activeId === 'string' && plans.some((x) => x.id === p.activeId) ? p.activeId : null
        return { ...current, plans, activeId }
      },
    },
  ),
)

/** the plan the UI should show: the active one, if it is not archived */
export const selectActivePlan = (s: Pick<PlansStore, 'plans' | 'activeId'>): Plan | undefined => s.plans.find((p) => p.id === s.activeId && !p.archived)

/**
 * Keeps active plans in step with the reader: applies what the reader has recorded now and again on every change.
 * Returns the unsubscribe. Shared by the website and the app (each mounts it once at its root).
 */
export function trackPlanReading(): () => void {
  const hasActive = () => usePlans.getState().plans.some((p) => !p.archived && !p.finishedAt)
  const apply = () => {
    if (!hasActive()) return
    const { readVerses, readingProgress } = useAppStore.getState()
    usePlans.getState().syncReading({ readVerses, readingProgress })
  }
  apply()
  const offReading = useAppStore.subscribe((s, p) => {
    if (s.readVerses !== p.readVerses || s.readingProgress !== p.readingProgress) apply()
  })
  // a plan that appears later (created, restored, synced from another device) catches up on reading done since its start
  const offPlans = usePlans.subscribe((s, p) => {
    if (s.plans !== p.plans && s.plans.length > p.plans.length) apply()
  })
  return () => {
    offReading()
    offPlans()
  }
}
