/**
 * Local prayer notifications (expo-notifications). Works in Expo Go (local only; Android push is not used).
 * Everything here is a no-op on web. expo-notifications is imported lazily so the web preview never loads it.
 */
import { AppState, Linking, Platform } from 'react-native'
import { useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { buildReminders } from '@shared/lib/prayer/reminders'
import { REMINDER_KEYS } from '@shared/lib/prayer/times'
import { customSoundsAvailable } from '@/features/native/availability'
import { channelFor, LEGACY_CHANNELS, planNotifications, planSignature, type PlannedNotification, type Sound } from './plan'

const supported = Platform.OS === 'ios' || Platform.OS === 'android'
const load = () => import('expo-notifications')

/**
 * Bundled notification sounds — original tones synthesised by scripts/make-notification-tones.py and
 * registered in app.json → plugins → expo-notifications → "sounds". iOS plays the .caf from the app
 * bundle, Android the .mp3 from res/raw (different base names, since the plugin copies every file to
 * both platforms). Expo Go cannot play bundled sounds, so there (and on web) everything uses the system default.
 */
const SOUND_FILES: Record<'ios' | 'android', Record<Sound, string | null>> = {
  ios: { azan: 'noor_azan.caf', chime: 'noor_chime.caf', silent: null },
  android: { azan: 'noor_azan_android.mp3', chime: 'noor_chime_android.mp3', silent: null },
}
export const CUSTOM_SOUND_FILE: Record<Sound, string | null> =
  customSoundsAvailable() && (Platform.OS === 'ios' || Platform.OS === 'android') ? SOUND_FILES[Platform.OS] : { azan: null, chime: null, silent: null }

export type PermissionState = 'unsupported' | 'undetermined' | 'granted' | 'denied'

let handlerSet = false
async function ensureHandler() {
  if (handlerSet || !supported) return
  handlerSet = true
  const N = await load()
  N.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) })
}

async function ensureChannels() {
  if (Platform.OS !== 'android') return
  const N = await load()
  const base = { enableVibrate: true, lockscreenVisibility: N.AndroidNotificationVisibility.PUBLIC, lightColor: '#0c6149' }
  // channel sounds can't change after creation: retire the old ids so existing installs get the new sounds
  await Promise.all(LEGACY_CHANNELS.map((id) => N.deleteNotificationChannelAsync(id).catch(() => {})))
  await Promise.all([
    N.setNotificationChannelAsync(channelFor('azan'), { ...base, name: 'Prayer · Azan', importance: N.AndroidImportance.MAX, sound: CUSTOM_SOUND_FILE.azan ?? 'default', vibrationPattern: [0, 400, 200, 400] }),
    N.setNotificationChannelAsync(channelFor('chime'), { ...base, name: 'Prayer · Chime', importance: N.AndroidImportance.HIGH, sound: CUSTOM_SOUND_FILE.chime ?? 'default', vibrationPattern: [0, 250] }),
    N.setNotificationChannelAsync(channelFor('silent'), { ...base, name: 'Prayer · Silent', importance: N.AndroidImportance.LOW, sound: null, enableVibrate: false }),
  ])
}

export async function getPermission(): Promise<PermissionState> {
  if (!supported) return 'unsupported'
  const N = await load()
  const s = await N.getPermissionsAsync()
  if (s.granted || s.ios?.status === N.IosAuthorizationStatus.PROVISIONAL) return 'granted'
  return s.canAskAgain ? 'undetermined' : 'denied'
}

export async function requestPermission(): Promise<PermissionState> {
  if (!supported) return 'unsupported'
  await ensureChannels() // Android 13+ only prompts once a channel exists
  const N = await load()
  const s = await N.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })
  return s.granted ? 'granted' : s.canAskAgain ? 'undetermined' : 'denied'
}

export const openSystemSettings = () => Linking.openSettings().catch(() => {})

/** the plan for the current prefs: next 7 days of every enabled reminder */
export function currentPlan(now = Date.now()): PlannedNotification[] {
  const { latitude, longitude, city } = useAppStore.getState().location
  if (latitude == null || longitude == null) return []
  const { reminders, madhab, tz } = usePrayerPrefs.getState()
  if (!REMINDER_KEYS.some((k) => reminders[k].on)) return []
  const items = buildReminders({ lat: latitude, lon: longitude, method: useAppStore.getState().prayerMethod, madhab, tz, reminders, days: 7, now, city })
  return planNotifications(items, { now, lang: useAppStore.getState().language as 'en' | 'bn' | 'ar' })
}

let lastSig = ''
let running: Promise<number> | null = null

/** (Re)schedules everything. Cheap when nothing changed. Returns how many notifications are pending. */
export function syncNotifications(force = false): Promise<number> {
  if (!supported) return Promise.resolve(0)
  running = (running ?? Promise.resolve(0)).catch(() => 0).then(async () => {
    const plan = currentPlan()
    const sig = planSignature(plan)
    if (!force && sig === lastSig) return plan.length
    const N = await load()
    if (plan.length && (await getPermission()) !== 'granted') {
      await N.cancelAllScheduledNotificationsAsync()
      lastSig = ''
      return 0
    }
    await ensureHandler()
    await ensureChannels()
    await N.cancelAllScheduledNotificationsAsync()
    for (const p of plan) {
      await N.scheduleNotificationAsync({
        identifier: p.id,
        content: { title: p.title, body: p.body, sound: p.sound === 'silent' ? false : (CUSTOM_SOUND_FILE[p.sound] ?? 'default'), data: { key: p.key } },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: p.fireAt, channelId: p.channelId },
      })
    }
    lastSig = sig
    return plan.length
  })
  return running
}

let started = false
/** Starts the app-wide sync once: on launch, foreground, and whenever prayer prefs / location / method / language change. */
export function startNotificationSync() {
  if (started || !supported) return
  started = true
  let timer: ReturnType<typeof setTimeout> | undefined
  const queue = () => {
    clearTimeout(timer)
    timer = setTimeout(() => void syncNotifications().catch(() => {}), 700)
  }
  usePrayerPrefs.subscribe(queue)
  useAppStore.subscribe((s, p) => {
    if (s.location !== p.location || s.prayerMethod !== p.prayerMethod || s.language !== p.language) queue()
  })
  AppState.addEventListener('change', (st) => st === 'active' && queue())
  queue()
}

/** permission state for UI (refreshes when the app returns from system settings) */
export function useNotificationPermission() {
  const [state, setState] = useState<PermissionState | 'loading'>('loading')
  const refresh = useCallback(() => void getPermission().then(setState).catch(() => setState('unsupported')), [])
  useEffect(() => {
    refresh()
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh())
    return () => sub.remove()
  }, [refresh])
  const request = useCallback(async () => {
    const r = await requestPermission()
    setState(r)
    if (r === 'granted') void syncNotifications(true).catch(() => {})
    return r
  }, [])
  return { state, request, refresh }
}

/** a one-off test notification 5 seconds from now */
export async function sendTestNotification(title: string, body: string, sound: Sound) {
  if (!supported) return false
  const N = await load()
  await ensureHandler()
  await ensureChannels()
  await N.scheduleNotificationAsync({
    content: { title, body, sound: sound === 'silent' ? false : (CUSTOM_SOUND_FILE[sound] ?? 'default') },
    trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: channelFor(sound) },
  })
  return true
}
