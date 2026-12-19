/**
 * The live prayer countdown — iOS Live Activity (lock screen + Dynamic Island) or, on Android, an ongoing
 * notification whose chronometer counts down (status-bar chip on Android 16+).
 *
 * - startCountdown(): the Prayer screen's "Start live countdown" button.
 * - auto-start (useNativePrefs.autoCountdown): Android posts it from AlarmManager ~30 min before each
 *   prayer even with the app closed. iOS cannot start a Live Activity from the background without a push
 *   server, so there it starts whenever the app is open (or opened) inside that 30-minute window.
 * - It turns into "It's time for Asr" at the prayer time and goes away ~10 minutes later.
 *
 * Every function is a no-op in Expo Go and on web.
 */
import { AppState, Platform } from 'react-native'
import { requireOptionalNativeModule } from 'expo'
import { androidCountdownAvailable, liveActivityAvailable, liveCountdownAvailable } from './availability'
import { useNativePrefs } from './prefs'
import { prayerInput } from './snapshot'
import { countdownAlarms, countdownEndsAt, countdownProps, nextFard, shouldAutoStart, withoutDismissed, type CountdownProps, type Lang } from './model'
import { prayerUrl } from './links'
import { getPermission, requestPermission } from '@/features/notifications/scheduler'

interface AndroidCountdownModule {
  show(at: number, title: string, body: string, chip: string, url: string, channelName: string, timeTitle: string, timeBody: string): void
  hide(): void
  schedule(json: string, url: string, channelName: string): number
  clearSchedule(): void
}

const CHANNEL: Record<Lang, string> = { en: 'Prayer countdown', bn: 'নামাজের কাউন্টডাউন', ar: 'العد التنازلي للصلاة' }

function android(): AndroidCountdownModule | null {
  if (!androidCountdownAvailable()) return null
  try {
    return requireOptionalNativeModule<AndroidCountdownModule>('PrayerCountdownModule')
  } catch {
    return null
  }
}

const liveActivities = async () => (await import('@/widgets/prayer-countdown')).default

/** notification texts for the Android countdown */
function androidTexts(p: Pick<CountdownProps, 'name' | 'time' | 'city'>, lang: Lang) {
  const title = { en: `${p.name} at ${p.time}`, bn: `${p.name} · ${p.time}`, ar: `${p.name} · ${p.time}` }[lang]
  const lead = { en: 'Time left until the prayer', bn: 'নামাজের বাকি সময়', ar: 'الوقت المتبقي حتى الصلاة' }[lang]
  // posted by an alarm at the prayer time, replacing the chronometer
  const timeTitle = { en: `It's time for ${p.name}`, bn: `${p.name}-এর সময় হয়েছে`, ar: `حان وقت ${p.name}` }[lang]
  const timeBody = p.city ? `${p.time} · ${p.city}` : p.time
  return { title, body: p.city ? `${lead} · ${p.city}` : lead, chip: p.name, timeTitle, timeBody }
}

let endTimer: ReturnType<typeof setTimeout> | undefined

function armEndTimer(at: number) {
  clearTimeout(endTimer)
  const wait = at - Date.now()
  // JS timers only run while the app is alive; ends are also re-checked on every foreground / background run
  if (wait > 0 && wait < 6 * 3600_000) endTimer = setTimeout(() => void refreshCountdown().catch(() => {}), wait + 1000)
}

export type StartResult = 'started' | 'unavailable' | 'noLocation' | 'denied' | 'failed'

/** Starts (or restarts) the countdown to the next prayer. */
export async function startCountdown(opts: { auto?: boolean } = {}): Promise<StartResult> {
  if (!liveCountdownAvailable()) return 'unavailable'
  const now = Date.now()
  const input = prayerInput(now)
  if (!input) return 'noLocation'
  const next = nextFard(input.days, input.tz, input.lang, now)
  if (!next) return 'failed'
  const props = countdownProps(next, now, input.tz, input.lang, input.city)
  try {
    if (Platform.OS === 'ios') {
      const factory = await liveActivities()
      await Promise.all(factory.getInstances().map((a) => a.end('immediate').catch(() => {})))
      const activity = factory.start(props, prayerUrl(), new Date(next.at))
      useNativePrefs.getState().set({ active: { id: activity.getId(), at: next.at, key: next.key, auto: !!opts.auto }, ...(opts.auto ? {} : { dismissedAt: null }) })
    } else {
      const mod = android()
      if (!mod) return 'unavailable'
      // Android 13+: an ongoing notification needs the notification permission too
      let perm = await getPermission()
      if (perm !== 'granted' && !opts.auto) perm = await requestPermission()
      if (perm !== 'granted') return 'denied'
      const tx = androidTexts(props, input.lang)
      mod.show(next.at, tx.title, tx.body, tx.chip, prayerUrl(), CHANNEL[input.lang], tx.timeTitle, tx.timeBody)
      useNativePrefs.getState().set({ active: { id: '', at: next.at, key: next.key, auto: !!opts.auto }, ...(opts.auto ? {} : { dismissedAt: null }) })
    }
    armEndTimer(next.at)
    return 'started'
  } catch (e) {
    if (__DEV__) console.warn('[countdown] start failed', e)
    return 'failed'
  }
}

/** Takes the countdown down now (the user's Stop): that prayer is not auto-started again. */
export async function stopCountdown(): Promise<void> {
  clearTimeout(endTimer)
  const { active, set } = useNativePrefs.getState()
  set({ active: null, ...(active ? { dismissedAt: active.at } : {}) })
  if (Platform.OS === 'android') syncAndroidAlarms(Date.now())
  try {
    if (Platform.OS === 'ios' && liveActivityAvailable()) {
      const factory = await liveActivities()
      await Promise.all(factory.getInstances().map((a) => a.end('immediate').catch(() => {})))
    } else {
      android()?.hide()
    }
  } catch {
    // already gone
  }
}

/** Rebuilds the Android auto-start alarms from the current schedule (or clears them when auto is off). */
function syncAndroidAlarms(now: number) {
  const mod = android()
  if (!mod) return
  const input = prayerInput(now)
  if (!useNativePrefs.getState().autoCountdown || !input) {
    mod.clearSchedule()
    return
  }
  const items = withoutDismissed(countdownAlarms(input.days, input.tz, input.lang, now, 12), useNativePrefs.getState().dismissedAt).map((a) => {
    const tx = androidTexts({ name: a.title, time: a.body, city: input.city ?? '' }, input.lang)
    return { fireAt: a.fireAt, at: a.at, title: tx.title, body: tx.body, chip: tx.chip, timeTitle: tx.timeTitle, timeBody: tx.timeBody }
  })
  mod.schedule(JSON.stringify(items), prayerUrl(), CHANNEL[input.lang])
}

let refreshing: Promise<void> = Promise.resolve()

/**
 * Keeps the countdown honest: ends one whose prayer has passed, hands an iOS activity whose prayer has
 * just arrived to the system to dismiss on its own, auto-starts inside the window, and (Android)
 * rebuilds the alarms. Called on launch, foreground, settings changes and from the background task.
 */
export function refreshCountdown(): Promise<void> {
  if (!liveCountdownAvailable()) return Promise.resolve()
  refreshing = refreshing
    .catch(() => {})
    .then(async () => {
      const now = Date.now()
      const { active, autoCountdown } = useNativePrefs.getState()

      if (Platform.OS === 'ios') {
        const factory = await liveActivities()
        const live = factory.getInstances()
        for (const a of live) {
          const mine = active && a.getId() === active.id
          if (!mine || now >= countdownEndsAt(active.at)) await a.end('immediate').catch(() => {})
          // prayer time reached: end now with a delayed dismissal so iOS removes it by itself even if the app is closed
          else if (now >= active.at) await a.end({ after: new Date(countdownEndsAt(active.at)) }).catch(() => {})
        }
        if (active && (now >= countdownEndsAt(active.at) || !live.some((a) => a.getId() === active.id))) {
          // the activity vanished before its prayer: the user swiped it away — don't bring it back
          useNativePrefs.getState().set({ active: null, ...(now < active.at && !live.some((a) => a.getId() === active.id) ? { dismissedAt: active.at } : {}) })
        }
      } else {
        syncAndroidAlarms(now)
        if (active && now >= countdownEndsAt(active.at)) useNativePrefs.getState().set({ active: null })
      }

      const still = useNativePrefs.getState().active
      if (still && now < still.at) armEndTimer(still.at)

      // auto-start: only from the foreground (iOS requirement; on Android the alarm normally did it already)
      if (autoCountdown && AppState.currentState === 'active') {
        const input = prayerInput(now)
        const next = input ? nextFard(input.days, input.tz, input.lang, now) : null
        if (shouldAutoStart(next, now, still?.at, useNativePrefs.getState().dismissedAt)) await startCountdown({ auto: true })
      }
    })
    .catch((e) => {
      if (__DEV__) console.warn('[countdown] refresh failed', e)
    })
  return refreshing
}
