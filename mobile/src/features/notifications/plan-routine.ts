/**
 * The reading-plan reminder for the current prefs + active plan. Reads the stores; the pure planner is in
 * plan-reminder.ts. scheduler.ts merges the result with the other fixed-time notifications and reserves its slots
 * (≤ PLAN_REMINDER_DAYS) before trimming the prayer reminders, so the total stays under MAX_PENDING.
 */
import { useAppStore } from '@shared/lib/store'
import { usePlans, selectActivePlan } from '@shared/lib/stores/plans'
import { planPlanReminders } from './plan-reminder'
import { usePlanReminderPrefs } from './plan-reminder-prefs'
import type { PlannedExtra } from './extra'
import type { Lang } from './plan'

export function planRoutine(now = Date.now()): PlannedExtra[] {
  const { enabled, hour, minute } = usePlanReminderPrefs.getState()
  if (!enabled) return []
  const plan = selectActivePlan(usePlans.getState())
  if (!plan) return []
  return planPlanReminders({ now, hour, minute, lang: useAppStore.getState().language as Lang, plan })
}
