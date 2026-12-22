/**
 * The routine notifications (morning/evening adhkar, suhoor/iftar alarms) for the current prefs. Reads the stores;
 * the pure planners live in adhkar-reminders.ts / ramadan-alarms.ts. scheduler.ts merges the result with the daily
 * ayah and reserves their slots before trimming the prayer reminders, so the total stays under MAX_PENDING.
 */
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { getMoonShift } from '@shared/lib/stores/moon'
import { dayParts } from '@shared/lib/prayer/times'
import { planAdhkarReminders } from './adhkar-reminders'
import { useAdhkarPrefs } from './adhkar-prefs'
import { planRamadanAlarms } from './ramadan-alarms'
import { cityLabel } from '@/lib/place-name'
import { useRamadanPrefs } from './ramadan-prefs'
import { ramadanStatus, ramadanTimetable } from '../prayer/ramadan'
import type { PlannedExtra } from './extra'
import type { Lang } from './plan'

export function adhkarPlan(now = Date.now()): PlannedExtra[] {
  const { morning, evening } = useAdhkarPrefs.getState()
  if (!morning.on && !evening.on) return []
  return planAdhkarReminders({ now, prefs: { morning, evening }, lang: useAppStore.getState().language as Lang })
}

export function ramadanPlan(now = Date.now()): PlannedExtra[] {
  const { suhoor, iftar } = useRamadanPrefs.getState()
  if (!suhoor.on && !iftar.on) return []
  const { latitude, longitude, city } = useAppStore.getState().location
  if (latitude == null || longitude == null) return []
  const { madhab, tz } = usePrayerPrefs.getState()
  const status = ramadanStatus(dayParts(now, tz), getMoonShift())
  // the next Ramadan is too far away to schedule anything; the first days are picked up as it approaches
  if (status.phase === 'before' && status.daysToStart > 4) return []
  const days = ramadanTimetable(status.span, { lat: latitude, lon: longitude, method: useAppStore.getState().prayerMethod, madhab })
  const lang = useAppStore.getState().language as Lang
  return planRamadanAlarms({ now, days, prefs: { suhoor, iftar }, lang, tz, city: cityLabel(city, lang, { latitude, longitude }) })
}

/** everything beyond the prayer reminders and the daily ayah */
export const routinePlan = (now = Date.now()): PlannedExtra[] => [...adhkarPlan(now), ...ramadanPlan(now)]
