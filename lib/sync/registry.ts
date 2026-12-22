'use client'
import type { StoreApi } from 'zustand'
import { useAppStore } from '@/lib/store'
import { useReader } from '@/lib/stores/reader'
import { useHifz } from '@/lib/stores/hifz'
import { useJourney } from '@/lib/stores/journey'
import { usePlans } from '@/lib/stores/plans'
import { useDhikr } from '@/lib/stores/dhikr'
import { usePrayerPrefs } from '@/lib/stores/prayer'
import { usePlayerPrefs } from '@/lib/audio/prefs'
import { useExcused, useWorship } from '@/lib/stores/worship'
import { applyExcusedWire, excusedTakesPart, excusedWire } from '@/lib/worship/excused'
import { isUntouched, normalizeWorship, toWire } from '@/lib/worship/state'
import type { SyncKey } from './types'

/** Which zustand stores take part in sync, and which fields of them stay on the device. */
export interface SyncedStore {
  key: SyncKey
  store: StoreApi<Record<string, unknown>>
  /** state fields that are device-specific / ephemeral and never leave the device */
  exclude: string[]
  /** what this store sends, when that is not simply its fields */
  pick?: () => Record<string, unknown>
  /** take in cloud data, when that is not simply setting the fields */
  apply?: (data: Record<string, unknown>) => void
  /** false = leave this store out of the sync: nothing is uploaded, merged or applied (`remote` = the cloud copy, if any) */
  takesPart?: (remote: Record<string, unknown> | undefined) => boolean
}

export const SYNCED_STORES: SyncedStore[] = [
  { key: 'quran-store', store: useAppStore as unknown as StoreApi<Record<string, unknown>>, exclude: ['ui', 'audioState', 'location'] },
  { key: 'noor-reader', store: useReader as unknown as StoreApi<Record<string, unknown>>, exclude: [] },
  { key: 'noor-hifz', store: useHifz as unknown as StoreApi<Record<string, unknown>>, exclude: [] },
  { key: 'noor-journey', store: useJourney as unknown as StoreApi<Record<string, unknown>>, exclude: [] },
  { key: 'noor-plans', store: usePlans as unknown as StoreApi<Record<string, unknown>>, exclude: [] },
  { key: 'noor-dhikr', store: useDhikr as unknown as StoreApi<Record<string, unknown>>, exclude: [] },
  // `tz` belongs to the device's location (quran-store `location`, which never syncs): syncing it alone would show
  // another device's timezone next to this device's coordinates, i.e. wrong prayer times.
  { key: 'noor-prayer-prefs', store: usePrayerPrefs as unknown as StoreApi<Record<string, unknown>>, exclude: ['tz'] },
  { key: 'noor-player', store: usePlayerPrefs as unknown as StoreApi<Record<string, unknown>>, exclude: [] },
  {
    key: 'noor-worship',
    store: useWorship as unknown as StoreApi<Record<string, unknown>>,
    exclude: [],
    pick: () => toWire(useWorship.getState()),
    apply: (d) => useWorship.setState(normalizeWorship(d)),
    // someone who never opened the tracker uploads nothing, not even an empty record
    takesPart: (remote) => remote !== undefined || !isUntouched(useWorship.getState()),
  },
  // excused days are only ever sent by a device whose owner turned that on; see lib/worship/excused.ts
  {
    key: 'noor-worship-private',
    store: useExcused as unknown as StoreApi<Record<string, unknown>>,
    exclude: [],
    pick: () => excusedWire(useExcused.getState()) as Record<string, unknown>,
    apply: (d) => useExcused.setState(applyExcusedWire(useExcused.getState(), d)),
    takesPart: (remote) => excusedTakesPart(useExcused.getState(), remote),
  },
]

/** JSON-safe snapshot of a store's data (no functions, no excluded fields). */
export function pickData(s: SyncedStore): Record<string, unknown> {
  if (s.pick) return JSON.parse(JSON.stringify(s.pick()))
  const state = s.store.getState()
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(state)) {
    if (typeof v === 'function' || s.exclude.includes(k)) continue
    out[k] = v
  }
  return JSON.parse(JSON.stringify(out))
}

/** Remove device-only fields from data that came from the cloud (older clients may still have sent them). */
export function withoutExcluded(s: SyncedStore, data: Record<string, unknown>): Record<string, unknown> {
  if (!s.exclude.length) return data
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(data)) if (!s.exclude.includes(k)) out[k] = v
  return out
}
