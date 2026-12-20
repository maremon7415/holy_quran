/** Device-only preference for the daily reading-plan reminder (opt-in, default 8:00 PM). Not synced: it is about this phone. */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_PLAN_TIME } from './plan-reminder'

interface PlanReminderPrefs {
  enabled: boolean
  hour: number
  minute: number
  set: (p: Partial<Omit<PlanReminderPrefs, 'set'>>) => void
}

export const usePlanReminderPrefs = create<PlanReminderPrefs>()(
  persist((set) => ({ enabled: false, hour: DEFAULT_PLAN_TIME.hour, minute: DEFAULT_PLAN_TIME.minute, set: (p) => set(p) }), { name: 'noor-plan-reminder', version: 1 }),
)
