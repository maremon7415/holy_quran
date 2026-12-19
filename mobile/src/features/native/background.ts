/**
 * Periodic background refresh (expo-background-task: BGTaskScheduler on iOS, WorkManager on Android —
 * the OS decides when, roughly every 30–60 min at best). Extends the iOS widget timeline, redraws the
 * Android widgets, rebuilds the Android countdown alarms and ends a Live Activity whose prayer is over.
 *
 * defineTask must run at module scope when the JS bundle loads, so this file is imported from the root
 * layout. Skipped entirely on web and in Expo Go (the task would never be scheduled there).
 */
import { Platform } from 'react-native'
import { isExpoGo } from './availability'

export const REFRESH_TASK = 'noor-native-refresh'

const enabled = (Platform.OS === 'ios' || Platform.OS === 'android') && !isExpoGo

if (enabled) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const BackgroundTask = require('expo-background-task') as typeof import('expo-background-task')
    TaskManager.defineTask(REFRESH_TASK, async () => {
      try {
        const [{ syncWidgets }, { refreshCountdown }] = await Promise.all([import('./widgets-sync'), import('./countdown')])
        await syncWidgets({ force: true })
        await refreshCountdown()
        return BackgroundTask.BackgroundTaskResult.Success
      } catch {
        return BackgroundTask.BackgroundTaskResult.Failed
      }
    })
  } catch {
    // native modules missing from this binary: nothing to schedule
  }
}

/** registers the periodic task once (idempotent) */
export async function registerBackgroundRefresh() {
  if (!enabled) return
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const BackgroundTask = require('expo-background-task') as typeof import('expo-background-task')
    if ((await BackgroundTask.getStatusAsync()) !== BackgroundTask.BackgroundTaskStatus.Available) return
    if (await TaskManager.isTaskRegisteredAsync(REFRESH_TASK)) return
    await BackgroundTask.registerTaskAsync(REFRESH_TASK, { minimumInterval: 60 })
  } catch {
    // not available on this device
  }
}
