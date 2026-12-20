import { useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'
import { router } from 'expo-router'
import { useAppStore } from '@shared/lib/store'
import { dateStr } from '@shared/lib/hifz/srs'
import { usePlans, selectActivePlan } from '@shared/lib/stores/plans'
import { ordToAyah, planStatus, startAyah, type Plan, type PlanStatus } from '@shared/lib/plans'

/** today's date (YYYY-MM-DD), refreshed when the app returns to the foreground so a plan rolls over at midnight */
export function useToday(): string {
  const [today, setToday] = useState(() => dateStr())
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setToday(dateStr()))
    return () => sub.remove()
  }, [])
  return today
}

export interface ActivePlan {
  plan: Plan
  status: PlanStatus
  today: string
}

/** the active plan and where it stands today, or null */
export function useActivePlan(): ActivePlan | null {
  const plans = usePlans((s) => s.plans)
  const activeId = usePlans((s) => s.activeId)
  const today = useToday()
  const plan = selectActivePlan({ plans, activeId })
  return useMemo(() => (plan ? { plan, status: planStatus(plan, today), today } : null), [plan, today])
}

/** opens the reader at the first unread ayah of today's portion */
export function readNow(a: ActivePlan) {
  const [s, ay] = startAyah(a.status, a.plan.doneOrd)
  router.push({ pathname: '/surah/[id]', params: { id: String(s), ayah: String(ay) } })
}

/** opens the reader at a given ordinal (calendar days, "keep reading") */
export function readFrom(ord: number) {
  const [s, ay] = ordToAyah(ord)
  router.push({ pathname: '/surah/[id]', params: { id: String(s), ayah: String(ay) } })
}

/** manual check-off of today's portion (also counts toward the reading goal and streak, like the Khatam planner) */
export function markPortionRead(a: ActivePlan): boolean {
  const p = a.status.portion
  if (!p) return false
  useAppStore.getState().incrementVersesRead(p.ayahs)
  usePlans.getState().checkOff(a.plan.id, p.to)
  return true
}
