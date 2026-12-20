import { dayDiff, daysUntilDate, clampDays } from './schedule'
import { PRESET_DAYS, type Plan, type PlanPreset } from './plan'

/** days for a preset (custom needs the finish date) */
export function daysForPreset(preset: PlanPreset, opts: { endDate?: string; today: string; start?: string }): number {
  if (preset !== 'custom') return PRESET_DAYS[preset]
  if (!opts.endDate) return 30
  return daysUntilDate(opts.endDate, opts.start && dayDiff(opts.today, opts.start) > 0 ? opts.start : opts.today)
}

export function newPlan(input: { id: string; preset: PlanPreset; today: string; start?: string; endDate?: string; nowIso: string }): Plan {
  const start = input.start ?? input.today
  return {
    id: input.id,
    preset: input.preset,
    start,
    days: clampDays(daysForPreset(input.preset, { endDate: input.endDate, today: input.today, start })),
    endDate: input.preset === 'custom' ? input.endDate : undefined,
    doneOrd: 0,
    log: {},
    createdAt: input.nowIso,
    finishedAt: null,
  }
}
