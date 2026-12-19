/**
 * Keeps the home-screen widgets in step with the app.
 *
 * iOS: a WidgetKit timeline — one entry for every moment the picture changes over the next ~3 days
 *      (each prayer, 30 min before each prayer, each midnight), so the widget stays right without the
 *      app being opened; the last entry asks the user to open the app.
 * Android: Glance has no timelines, so the widget receives every upcoming time and picks "next" itself
 *      each time it is drawn; the periodic background refresh (./background.ts) redraws it.
 *
 * Runs on launch, on foreground, when location / method / madhab / language / theme change, and from
 * the background task. A no-op in Expo Go and on web.
 */
import { Platform } from 'react-native'
import type { SQLiteDatabase } from 'expo-sqlite'
import { quran } from '@/data/quran-db'
import { widgetsAvailable } from './availability'
import { currentColors, currentLang, inputSignature, prayerInput } from './snapshot'
import { ayahProps, ayahSchedule, buildPrayerTimeline, emptyPrayerProps, prayerPropsAt, type AyahWidgetProps, type VerseText } from './model'

const AYAH_DAYS = 6
const MIN_GAP = 20 * 60_000

/** verse texts already read from the bundled Quran DB (the background task has no DB handle) */
const verses = new Map<string, VerseText>()
let lastSig = ''
let lastAt = 0
let running: Promise<void> = Promise.resolve()

async function loadVerses(db: SQLiteDatabase | null, keys: string[]) {
  if (!db) return
  for (const key of keys) {
    if (verses.has(key)) continue
    const [s, a] = key.split(':').map(Number)
    const row = await quran.verse(db, s, a).catch(() => null)
    if (row) verses.set(key, { ar: row.ar, en: row.en, bn: row.bn })
  }
}

async function syncPrayer(now: number) {
  const { default: widget } = await import('@/widgets/next-prayer')
  const input = prayerInput(now)
  if (!input) {
    widget.updateSnapshot(emptyPrayerProps(currentLang(), currentColors()))
    return
  }
  if (Platform.OS === 'ios') {
    // iOS never reads `upcoming` (the timeline does that job) — keep each entry small
    widget.updateTimeline(buildPrayerTimeline(input, now).map((e) => ({ date: new Date(e.date), props: { ...e.props, upcoming: [] } })))
  } else {
    widget.updateSnapshot(prayerPropsAt(input, now))
  }
}

async function syncAyah(now: number, db: SQLiteDatabase | null) {
  const plan = ayahSchedule(now, AYAH_DAYS)
  await loadVerses(db, plan.map((p) => p.key))
  // without the texts (cold background run) leave the widget as the last foreground sync made it
  if (!plan.every((p) => verses.has(p.key))) return
  const { default: widget } = await import('@/widgets/ayah-of-day')
  const lang = currentLang()
  const colors = currentColors()
  const days = plan.map((p) => ({ from: p.date, props: ayahProps(p.key, verses.get(p.key) ?? null, lang, colors) }))
  if (Platform.OS === 'ios') {
    widget.updateTimeline(days.map((d) => ({ date: new Date(d.from), props: d.props as AyahWidgetProps })))
  } else {
    widget.updateSnapshot({ v: 1, days: days.map((d) => ({ ...d.props, from: d.from })) })
  }
}

/**
 * Pushes fresh widget data. Cheap to call often: skipped when nothing the widgets show has changed in
 * the last 20 minutes, unless `force`.
 */
export function syncWidgets(opts: { db?: SQLiteDatabase | null; force?: boolean } = {}): Promise<void> {
  if (!widgetsAvailable()) return Promise.resolve()
  running = running
    .catch(() => {})
    .then(async () => {
      const now = Date.now()
      const sig = inputSignature()
      if (!opts.force && sig === lastSig && now - lastAt < MIN_GAP) return
      await syncPrayer(now)
      await syncAyah(now, opts.db ?? null)
      lastSig = sig
      lastAt = now
    })
    .catch((e) => {
      if (__DEV__) console.warn('[widgets] sync failed', e)
    })
  return running
}
