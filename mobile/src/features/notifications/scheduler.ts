/**
 * Local prayer notifications (expo-notifications). Works in Expo Go (local only; Android push is not used).
 * Everything here is a no-op on web. expo-notifications is imported lazily so the web preview never loads it.
 */
import { AppState, Linking, Platform } from 'react-native'
import { useEffect, useState, useCallback } from 'react'
import { router } from 'expo-router'
import type { SQLiteDatabase } from 'expo-sqlite'
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { onMoonShift } from '@shared/lib/stores/moon'
import { buildReminders } from '@shared/lib/prayer/reminders'
import { REMINDER_KEYS } from '@shared/lib/prayer/times'
import { customSoundsAvailable } from '@/features/native/availability'
import { hrefToRoute, parseAppHref } from '@/features/native/links'
import type { VerseText } from '@/features/native/model'
import { quran } from '@/data/quran-db'
import { useAppSettings } from '@/stores/app-settings'
import { channelFor, LEGACY_CHANNELS, MAX_PENDING, planNotifications, planSignature, type PlannedNotification, type Sound } from './plan'
import { DAILY_AYAH_CHANNEL, planDailyAyah, type PlannedDailyAyah } from './daily-ayah'
import { useDailyAyahPrefs } from './daily-ayah-prefs'
import { ADHKAR_CHANNEL } from './adhkar-reminders'
import { useAdhkarPrefs } from './adhkar-prefs'
import { RAMADAN_CHANNEL } from './ramadan-alarms'
import { useRamadanPrefs } from './ramadan-prefs'
import { routinePlan } from './routines'
import { PLAN_REMINDER_CHANNEL } from './plan-reminder'
import { usePlanReminderPrefs } from './plan-reminder-prefs'
import { planRoutine } from './plan-routine'
import { usePlans } from '@shared/lib/stores/plans'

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
    N.setNotificationChannelAsync(DAILY_AYAH_CHANNEL, { ...base, name: 'Ayah of the day', description: 'A verse of the Quran each day at the time you choose', importance: N.AndroidImportance.DEFAULT, sound: 'default', vibrationPattern: [0, 200] }),
    N.setNotificationChannelAsync(ADHKAR_CHANNEL, { ...base, name: 'Morning & evening adhkar', description: 'A reminder at the times you choose', importance: N.AndroidImportance.DEFAULT, sound: 'default', vibrationPattern: [0, 200] }),
    N.setNotificationChannelAsync(PLAN_REMINDER_CHANNEL, { ...base, name: 'Reading plan', description: "A reminder of today's Quran reading at the time you choose", importance: N.AndroidImportance.DEFAULT, sound: 'default', vibrationPattern: [0, 200] }),
    N.setNotificationChannelAsync(RAMADAN_CHANNEL, { ...base, name: 'Suhoor & iftar', description: 'Ramadan alarms before suhoor ends and before iftar', importance: N.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 300, 150, 300] }),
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

/** verse texts for the daily-ayah notifications, read from the bundled Quran DB (see primeDailyAyahTexts) */
const ayahTexts = new Map<string, VerseText>()

/** the daily "Ayah of the day" notifications for the current prefs (rolling 7 days) */
export function dailyAyahPlan(now = Date.now()): PlannedDailyAyah[] {
  const { enabled, hour, minute } = useDailyAyahPrefs.getState()
  if (!enabled) return []
  return planDailyAyah({ now, hour, minute, lang: useAppStore.getState().language as 'en' | 'bn' | 'ar', text: (k) => ayahTexts.get(k) ?? null })
}

/** loads the texts of the upcoming daily ayahs from the DB, then re-syncs if any were new */
export async function primeDailyAyahTexts(db: SQLiteDatabase | null) {
  if (!db || !supported || !useDailyAyahPrefs.getState().enabled) return
  let added = false
  for (const p of dailyAyahPlan()) {
    if (ayahTexts.has(p.key)) continue
    const [s, a] = p.key.split(':').map(Number)
    const row = await quran.verse(db, s, a).catch(() => null)
    if (row) {
      ayahTexts.set(p.key, { ar: row.ar, en: row.en, bn: row.bn })
      added = true
    }
  }
  if (added) await syncNotifications().catch(() => 0)
}

/** the plan for the current prefs: next 7 days of every enabled reminder (leaving room for the daily ayah) */
export function currentPlan(now = Date.now(), reserve = 0): PlannedNotification[] {
  const { latitude, longitude, city } = useAppStore.getState().location
  if (latitude == null || longitude == null) return []
  const { reminders, madhab, tz } = usePrayerPrefs.getState()
  if (!REMINDER_KEYS.some((k) => reminders[k].on)) return []
  const items = buildReminders({ lat: latitude, lon: longitude, method: useAppStore.getState().prayerMethod, madhab, tz, reminders, days: 7, now, city })
  return planNotifications(items, { now, lang: useAppStore.getState().language as 'en' | 'bn' | 'ar', limit: MAX_PENDING - reserve })
}

let lastSig = ''
let running: Promise<number> | null = null

/** (Re)schedules everything. Cheap when nothing changed. Returns how many notifications are pending. */
export function syncNotifications(force = false): Promise<number> {
  if (!supported) return Promise.resolve(0)
  running = (running ?? Promise.resolve(0)).catch(() => 0).then(async () => {
    // fixed-time notifications that open a screen: daily ayah + adhkar reminders + suhoor/iftar alarms. They are
    // reserved before the prayer plan is trimmed to MAX_PENDING (adhkar ≤ 8, Ramadan ≤ 8, ayah ≤ 7, reading plan ≤ 7)
    const ayahs = [...dailyAyahPlan(), ...routinePlan(), ...planRoutine()]
    const plan = currentPlan(Date.now(), ayahs.length)
    const sig = `${planSignature(plan)}#${planSignature(ayahs.map((a) => ({ ...a, sound: 'chime' as const })))}`
    if (!force && sig === lastSig) return plan.length + ayahs.length
    const N = await load()
    if ((plan.length || ayahs.length) && (await getPermission()) !== 'granted') {
      await N.cancelAllScheduledNotificationsAsync()
      lastSig = ''
      return 0
    }
    await ensureHandler()
    await ensureChannels()
    lastSig = ''
    await N.cancelAllScheduledNotificationsAsync()
    for (const p of plan) {
      await N.scheduleNotificationAsync({
        identifier: p.id,
        content: { title: p.title, body: p.body, sound: p.sound === 'silent' ? false : (CUSTOM_SOUND_FILE[p.sound] ?? 'default'), data: { key: p.key } },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: p.fireAt, channelId: p.channelId },
      })
    }
    for (const a of ayahs) {
      await N.scheduleNotificationAsync({
        identifier: a.id,
        content: { title: a.title, body: a.body, sound: 'default', data: { url: a.url, key: a.key } },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: a.fireAt, channelId: a.channelId },
      })
    }
    lastSig = sig
    return plan.length + ayahs.length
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
  useDailyAyahPrefs.subscribe(queue)
  useAdhkarPrefs.subscribe(queue)
  useRamadanPrefs.subscribe(queue)
  onMoonShift(queue)
  usePlanReminderPrefs.subscribe(queue)
  // the reminder text names the day's portion, so only plan changes (new plan, day finished, extended…) re-plan it;
  // the signature check below keeps ayah-by-ayah progress from touching the OS scheduler
  usePlans.subscribe((s, p) => s.plans !== p.plans && queue())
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

/**
 * Opens what a tapped notification points at (the daily ayah → the reader at that ayah). Handles the
 * cold start (the response that launched the app) and taps while running. Mounted once by NativeExtras.
 */
export function useNotificationTaps() {
  useEffect(() => {
    if (!supported) return
    let sub: { remove: () => void } | undefined
    let cancelled = false
    const seen = new Set<string>()
    const open = (r: { notification: { request: { identifier: string; content: { data?: Record<string, unknown> | null } } } } | null) => {
      if (!r) return
      const id = r.notification.request.identifier
      if (seen.has(id)) return
      seen.add(id)
      const data = r.notification.request.content.data ?? {}
      // daily ayah → its reader link; prayer reminders (data.key only) → the Prayer tab
      const href = parseAppHref(typeof data.url === 'string' ? data.url : typeof data.key === 'string' ? '/prayer' : null)
      if (!href || !useAppSettings.getState().onboarded) return
      // let the navigator settle on a cold start
      setTimeout(() => router.push(hrefToRoute(href) as never), 450)
    }
    void load().then(async (N) => {
      if (cancelled) return
      sub = N.addNotificationResponseReceivedListener((r) => {
        open(r)
        void N.clearLastNotificationResponseAsync().catch(() => {})
      })
      const last = await N.getLastNotificationResponseAsync().catch(() => null)
      if (!cancelled && last) {
        open(last)
        void N.clearLastNotificationResponseAsync().catch(() => {})
      }
    })
    return () => {
      cancelled = true
      sub?.remove()
    }
  }, [])
}
