'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { decodeDay, FIELD, type FastValue, type Prayer, type PrayerValue } from '@/lib/worship/codec'
import { CUSTOM_NAME_MAX, MAX_CUSTOM_DEEDS, DEEDS, customDeeds, deedOn } from '@/lib/worship/deeds'
import { emptyExcused, excusedDates, normalizeExcused, resetExcused, setExcusedDay, setSharing, type ExcusedData } from '@/lib/worship/excused'
import { rawOwed, type OwedInput } from '@/lib/worship/qada'
import { adoptRamadanShift, countQada, emptyWorship, isUntouched, mergeWorship, normalizeWorship, resetWorship, setMarks, setPref, setQadaBase, type PrefValue, type QadaKind, usesTracker, type WorshipData } from '@/lib/worship/state'

const now = () => Date.now() / 1000

/**
 * Names this device's make-up counter. Deliberately outside the `noor-` keys: a backup restored on another device must
 * not make two devices write the same counter.
 */
const DEVICE_KEY = 'nq-worship-device'
let device: string | null = null
export function worshipDevice(): string {
  if (device) return device
  try {
    device = localStorage.getItem(DEVICE_KEY)
    if (!device || !/^[a-z0-9]{8}$/.test(device)) {
      device = Array.from({ length: 8 }, () => Math.floor(Math.random() * 36).toString(36)).join('')
      localStorage.setItem(DEVICE_KEY, device)
    }
  } catch {
    device ??= Math.random().toString(36).slice(2, 10).padEnd(8, '0')
  }
  return device
}

const data = ({ days, prefs, base, done, resetAt }: WorshipData): WorshipData => ({ days, prefs, base, done, resetAt })

interface WorshipStore extends WorshipData {
  /** null clears the mark */
  markPrayer: (date: string, prayer: Prayer, v: PrayerValue | null, witrToo?: boolean) => void
  markFast: (date: string, v: FastValue | null) => void
  /** any other field (sunnah, witr, a deed…) */
  mark: (date: string, field: string, v: string | null) => void
  setPref: (key: string, v: PrefValue) => void
  /** one-off move of the app's former Ramadan switch, see lib/worship/state.ts */
  adoptRamadanShift: () => void
  addDeed: (name: string) => boolean
  removeDeed: (key: string) => void
  /** `n` made up on this device (negative = undo). Never takes the count below zero. */
  countQada: (kind: QadaKind, n: number, input?: OwedInput) => void
  setQada: (counts: Partial<Record<QadaKind, number>>) => void
  reset: () => void
}

/** The worship log (see lib/worship/state.ts for the data and how two devices merge). */
export const useWorship = create<WorshipStore>()(
  persist(
    (set, get) => {
      const apply = (f: (s: WorshipData) => WorshipData) => {
        const s = data(get())
        const next = f(s)
        if (next !== s) set(next)
      }
      /** two devices counting the same last one can leave the sum below zero; square it before adding anything new */
      const settle = (s: WorshipData, kind: QadaKind, input?: OwedInput) => {
        const raw = rawOwed(s, input)[kind]
        return raw < 0 ? countQada(s, worshipDevice(), kind, raw, now()) : s
      }
      return {
        ...emptyWorship(),
        markPrayer: (date, prayer, v, witrToo) =>
          apply((s) => {
            const field = FIELD[prayer]
            const fields: Record<string, string | null> = { [field]: v }
            if (prayer === 'isha') {
              const witr = decodeDay(date, s.days[date] ?? '').w?.v
              // where witr is made up too, it follows Isha into the count and back out of it
              if (v === 'q' && witrToo && (!witr || witr === '-')) fields.w = 'q'
              else if (v !== 'q' && witr === 'q') fields.w = null
            }
            let next = v === 'q' ? settle(s, field) : s
            next = setMarks(next, date, fields, now())
            return v === 'q' ? next : settle(settle(next, field), 'w')
          }),
        markFast: (date, v) =>
          apply((s) => settle(setMarks(v === 'q' ? settle(s, 'z') : s, date, { [FIELD.fast]: v }, now()), 'z')),
        mark: (date, field, v) => apply((s) => setMarks(s, date, { [field]: v }, now())),
        setPref: (key, v) => apply((s) => setPref(s, key, v, now())),
        addDeed: (name) => {
          const clean = name.replace(/\s+/g, ' ').trim().slice(0, CUSTOM_NAME_MAX)
          if (!clean || customDeeds(get()).length >= MAX_CUSTOM_DEEDS) return false
          const taken = get().prefs
          let id = ''
          do id = Array.from({ length: 4 }, () => Math.floor(Math.random() * 36).toString(36)).join('')
          while (taken[`c:${id}`])
          apply((s) => setPref(s, `c:${id}`, clean, now()))
          return true
        },
        removeDeed: (key) => apply((s) => setPref(s, key, '', now())),
        countQada: (kind, n, input) =>
          apply((s) => {
            const left = rawOwed(s, input)[kind]
            const step = n > 0 ? Math.min(n, Math.max(0, left)) : n
            return step ? countQada(s, worshipDevice(), kind, step, now()) : s
          }),
        setQada: (counts) => apply((s) => setQadaBase(s, counts, now())),
        adoptRamadanShift: () => apply(adoptRamadanShift),
        reset: () =>
          apply((s) => {
            if (isUntouched(s)) return s
            const at = now()
            const cleared = resetWorship(s, at)
            // the Hijri-date setting also moves the calendar and the Ramadan alarms, so clearing the log keeps it
            return s.prefs.moon ? setPref(cleared, 'moon', s.prefs.moon[0], at) : cleared
          }),
      }
    },
    {
      name: 'noor-worship',
      version: 1,
      partialize: (s) => data(s),
      // merging (not replacing) is what keeps two open tabs from overwriting each other, see watchTabs()
      merge: (persisted, current) => ({ ...current, ...mergeWorship(data(current), normalizeWorship(persisted)) }),
    },
  ),
)

interface ExcusedStore extends ExcusedData {
  setDay: (date: string, on: boolean) => void
  /** let excused days sync to the user's account (off by default) */
  setShare: (on: boolean) => void
  reset: () => void
}
const excused = ({ days, share, shareAt, off, resetAt }: ExcusedData): ExcusedData => ({ days, share, shareAt, off, resetAt })

/** Excused days: private to this device unless the user says otherwise (lib/worship/excused.ts). */
export const useExcused = create<ExcusedStore>()(
  persist(
    (set, get) => ({
      ...emptyExcused(),
      setDay: (date, on) => set(setExcusedDay(excused(get()), date, on, now())),
      setShare: (on) => set(setSharing(excused(get()), on, now())),
      reset: () => set(resetExcused(excused(get()), now())),
    }),
    {
      name: 'noor-worship-private',
      version: 1,
      partialize: (s) => excused(s),
      merge: (persisted, current) => ({ ...current, ...normalizeExcused(persisted) }),
    },
  ),
)

/** excused days as a set (stable while the days are unchanged) */
let cache: { days: ExcusedData['days']; set: Set<string> } | null = null
export function selectExcused(s: Pick<ExcusedData, 'days'>): ReadonlySet<string> {
  if (cache?.days !== s.days) cache = { days: s.days, set: excusedDates(s) }
  return cache.set
}

/**
 * Remembers a finished morning or evening adhkar set, whose counts the adhkar store throws away at midnight. Only for
 * people who use the tracker and follow that deed; anything already recorded by hand is left alone.
 * The adhkar store differs between web and app, so each passes its own. Returns the unsubscribe.
 */
export function trackAdhkar(source: { subscribe: (f: () => void) => () => void; finished: () => { day: string; morning: boolean; evening: boolean } }): () => void {
  const apply = () => {
    const s = useWorship.getState()
    if (!usesTracker(s)) return
    const f = source.finished()
    for (const d of DEEDS) {
      if (d.auto !== 'morning' && d.auto !== 'evening') continue
      if (f[d.auto] && deedOn(s, d) && !decodeDay(f.day, s.days[f.day] ?? '')[d.field]) s.mark(f.day, d.field, 'y')
    }
  }
  apply()
  const offSource = source.subscribe(apply)
  const offWorship = useWorship.subscribe((s, p) => {
    if (!usesTracker(p) && usesTracker(s)) apply()
  })
  return () => {
    offSource()
    offWorship()
  }
}

/** Web: a mark made in another tab reaches this one at once instead of being overwritten by it. */
function watchTabs() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  window.addEventListener('storage', (e: StorageEvent) => {
    if (!e.newValue) return
    if (e.key === 'noor-worship') void useWorship.persist.rehydrate()
    else if (e.key === 'noor-worship-private') void useExcused.persist.rehydrate()
  })
}
watchTabs()
