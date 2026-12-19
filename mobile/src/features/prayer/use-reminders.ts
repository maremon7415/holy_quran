import { useCallback } from 'react'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { REMINDER_KEYS, type ReminderKey } from '@shared/lib/prayer/times'
import { useNotificationPermission } from '@/features/notifications/scheduler'

export const FIVE: ReminderKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

/** Reminder switches + the OS permission flow in one place. */
export function useReminders() {
  const reminders = usePrayerPrefs((s) => s.reminders)
  const setReminder = usePrayerPrefs((s) => s.setReminder)
  const setAll = usePrayerPrefs((s) => s.setAllReminders)
  const perm = useNotificationPermission()
  const anyOn = REMINDER_KEYS.some((k) => reminders[k].on)

  const toggle = useCallback(
    (k: ReminderKey) => {
      const on = !usePrayerPrefs.getState().reminders[k].on
      setReminder(k, { on })
      if (on && (perm.state === 'undetermined' || perm.state === 'loading')) void perm.request()
    },
    [setReminder, perm],
  )
  const enableFive = useCallback(async () => {
    setAll({ on: false })
    for (const k of FIVE) setReminder(k, { on: true })
    return perm.request()
  }, [setAll, setReminder, perm])
  const disableAll = useCallback(() => setAll({ on: false }), [setAll])

  return { reminders, anyOn, toggle, enableFive, disableAll, setReminder, perm }
}
