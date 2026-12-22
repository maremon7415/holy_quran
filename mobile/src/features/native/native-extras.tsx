/**
 * Mounted once inside the root layout (under QuranDbProvider). Owns everything that connects the app to
 * the OS outside its own window:
 *   - home-screen widgets (./widgets-sync) and the live prayer countdown (./countdown)
 *   - Siri / Shortcuts / Spotlight intents (expo-app-intents) and their entity catalogs
 *   - home-screen quick actions on the app icon (expo-quick-actions)
 *   - the periodic background refresh (./background)
 *   - local notifications: boots the reminder / daily-ayah sync and opens tapped notifications
 * Renders nothing. Everything below no-ops in Expo Go and on web.
 */
import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { router } from 'expo-router'
import * as QuickActions from 'expo-quick-actions'
import { isAvailable as intentsAvailable, removePendingInvocationAsync, setEntityCatalogAsync, useAppIntents, type AppIntentInvocation } from 'expo-app-intents'
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { onMoonShift } from '@shared/lib/stores/moon'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { useQuranDb } from '@/data/quran-db'
import { useAppSettings } from '@/stores/app-settings'
import { ensureAudioEngine } from '@/features/audio/engine'
import { playSurahAlways } from '@/features/audio/store'
import { isExpoGo, isNativeOS } from './availability'
import { syncWidgets } from './widgets-sync'
import { refreshCountdown } from './countdown'
import { useNativePrefs } from './prefs'
import { prayerCatalog, surahCatalog } from './catalog'
import { registerBackgroundRefresh } from './background'
import { hrefToRoute, parseAppHref, surahValid, type AppHref } from './links'
import { currentLang } from './snapshot'
import { digits, type Lang } from './model'
import { primeDailyAyahTexts, startNotificationSync, useNotificationTaps } from '@/features/notifications/scheduler'
import { useDailyAyahPrefs } from '@/features/notifications/daily-ayah-prefs'

const enabled = isNativeOS && !isExpoGo

/** the cold-start readiness delay shared by quick actions and Siri intents (lets the navigator settle) */
const READY_MS = 450

function go(href: AppHref | null) {
  if (!href) return
  // like the Siri intents: nothing opens before onboarding is done
  if (!useAppSettings.getState().onboarded) return
  const r = hrefToRoute(href)
  // routes come from a fixed allow-list (links.ts), so the cast only bridges typed-routes' string unions
  router.push(r as never)
}

function continueHref(): AppHref {
  const recent = useAppStore.getState().recentlyViewed[0]
  if (!recent) return '/surah/1'
  return recent.lastAyahRead > 1 ? `/surah/${recent.surahNumber}?ayah=${recent.lastAyahRead}` : `/surah/${recent.surahNumber}`
}

// ───────────────────────── quick actions ─────────────────────────

function quickActionItems(lang: Lang): QuickActions.Action[] {
  const L = (en: string, bn: string, ar: string) => ({ en, bn, ar })[lang]
  const ios = Platform.OS === 'ios'
  const recent = useAppStore.getState().recentlyViewed[0]
  const ch = recent ? getChapterLite(recent.surahNumber) : null
  const name = ch ? (lang === 'bn' ? (ch.nameBn ?? ch.nameSimple) : lang === 'ar' ? ch.nameArabic : ch.nameSimple) : null
  return [
    {
      id: 'continue',
      title: L('Continue reading', 'পড়া চালিয়ে যান', 'تابع القراءة'),
      subtitle: name && recent ? `${name} · ${digits(String(recent.lastAyahRead || 1), lang)}` : null,
      icon: ios ? 'symbol:book' : 'shortcut_read',
      params: { href: continueHref() },
    },
    { id: 'qibla', title: L('Qibla', 'কিবলা', 'القبلة'), icon: ios ? 'symbol:location.north.circle' : 'shortcut_qibla', params: { href: '/qibla' } },
    { id: 'tasbih', title: L('Tasbih', 'তাসবিহ', 'التسبيح'), icon: ios ? 'symbol:circle.dotted.circle' : 'shortcut_tasbih', params: { href: '/tasbih' } },
    { id: 'prayer', title: L('Prayer times', 'নামাজের সময়', 'أوقات الصلاة'), icon: ios ? 'symbol:clock' : 'shortcut_prayer', params: { href: '/prayer' } },
  ]
}

function useQuickActions() {
  const lang = useAppStore((s) => s.language)
  const recent = useAppStore((s) => s.recentlyViewed[0])
  useEffect(() => {
    if (!enabled) return
    QuickActions.setItems(quickActionItems(currentLang())).catch(() => {})
  }, [lang, recent?.surahNumber, recent?.lastAyahRead])
  useEffect(() => {
    if (!enabled) return
    // cold start from a shortcut: route once the navigator has settled
    const first = QuickActions.initial
    const id = first ? setTimeout(() => go(parseAppHref(String(first.params?.href ?? ''))), READY_MS) : undefined
    const sub = QuickActions.addListener((a) => go(parseAppHref(String(a.params?.href ?? ''))))
    return () => {
      clearTimeout(id)
      sub.remove()
    }
  }, [])
}

// ───────────────────────── Siri / Shortcuts ─────────────────────────

async function handleIntent(inv: AppIntentInvocation) {
  switch (inv.name) {
    case 'openQibla':
      go('/qibla')
      break
    case 'openTasbih':
      go('/tasbih')
      break
    case 'openPrayer':
      go('/prayer')
      break
    case 'continueReading':
      go(continueHref())
      break
    case 'playSurah': {
      const n = Number(inv.params?.surah)
      if (!surahValid(n)) break
      ensureAudioEngine()
      playSurahAlways(n, 1)
      router.push('/player')
      break
    }
  }
}

function useIntents() {
  const handled = useRef(new Set<string>())
  const ready = useRef(false)
  useAppIntents(async (pending, fresh) => {
    if (!enabled) return
    const list = fresh ? [fresh] : pending
    // at-least-once delivery: an id can arrive again (pending snapshot + live event) — act on it once
    for (const inv of list) {
      if (handled.current.has(inv.id)) continue
      handled.current.add(inv.id)
      // not onboarded yet: ignore it (and clear it) like before
      if (!useAppSettings.getState().onboarded) {
        await removePendingInvocationAsync(inv.id).catch(() => {})
        continue
      }
      // cold start: give the navigator the same moment quick actions get
      if (!ready.current) {
        await new Promise((r) => setTimeout(r, READY_MS))
        ready.current = true
      }
      try {
        await handleIntent(inv)
        await removePendingInvocationAsync(inv.id)
      } catch (e) {
        // keep it pending (and allow a retry on the next delivery) rather than dropping it silently
        handled.current.delete(inv.id)
        if (__DEV__) console.warn('[intents] failed to handle', inv.name, e)
      }
    }
  })
}

let surahsPublished = false
async function publishCatalogs() {
  if (!enabled || Platform.OS !== 'ios' || !intentsAvailable()) return
  if (!surahsPublished) {
    await setEntityCatalogAsync('surah', surahCatalog())
    surahsPublished = true
  }
  await setEntityCatalogAsync('prayer', prayerCatalog())
}

// ───────────────────────── the component ─────────────────────────

export function NativeExtras() {
  const db = useQuranDb()
  const dbRef = useRef(db)
  useEffect(() => {
    dbRef.current = db
  }, [db])
  useQuickActions()
  useIntents()
  useNotificationTaps()

  // local notifications work in Expo Go too, so this is not behind `enabled`
  useEffect(() => {
    if (!isNativeOS) return
    startNotificationSync()
    let timer: ReturnType<typeof setTimeout> | undefined
    const prime = () => {
      clearTimeout(timer)
      timer = setTimeout(() => void primeDailyAyahTexts(dbRef.current).catch(() => {}), 900)
    }
    prime()
    const unsubs = [
      useDailyAyahPrefs.subscribe(prime),
      useAppStore.subscribe((s, p) => {
        if (s.language !== p.language) prime()
      }),
    ]
    const sub = AppState.addEventListener('change', (st) => st === 'active' && prime())
    return () => {
      clearTimeout(timer)
      unsubs.forEach((u) => u())
      sub.remove()
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = (force = false) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        void syncWidgets({ db: dbRef.current, force })
        void refreshCountdown()
        void publishCatalogs().catch(() => {})
      }, 600)
    }
    run(true)
    void registerBackgroundRefresh()
    const unsubs = [
      useAppStore.subscribe((s, p) => {
        if (s.location !== p.location || s.prayerMethod !== p.prayerMethod || s.language !== p.language) run(true)
      }),
      usePrayerPrefs.subscribe((s, p) => {
        if (s.madhab !== p.madhab || s.tz !== p.tz) run(true)
      }),
      onMoonShift(() => run(true)),
      useAppSettings.subscribe((s, p) => {
        if (s.theme !== p.theme || s.systemLight !== p.systemLight || s.systemDark !== p.systemDark) run(true)
      }),
      useNativePrefs.subscribe((s, p) => {
        if (s.autoCountdown !== p.autoCountdown) void refreshCountdown()
      }),
    ]
    const sub = AppState.addEventListener('change', (st) => st === 'active' && run())
    return () => {
      clearTimeout(timer)
      unsubs.forEach((u) => u())
      sub.remove()
    }
  }, [])
  return null
}
