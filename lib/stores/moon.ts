'use client'
/**
 * The reader's Hijri-date setting. It is kept as the `moon` preference of the worship log, where it has always been:
 * a timestamped register that syncs per setting, uploads nothing until someone chooses, and that older clients read as
 * "not chosen" when they meet a value they do not know (lib/worship/state.ts).
 */
import { usePrayerPrefs } from '@/lib/stores/prayer'
import { useWorship } from '@/lib/stores/worship'
import { resolveMoonShift, toMoonSetting, type MoonSetting, type MoonShift } from '@/lib/places/moon'

export const deviceZone = (): string | null => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null
  } catch {
    return null
  }
}

export const useMoonSetting = (): MoonSetting => toMoonSetting(useWorship((s) => s.prefs.moon?.[0]))

/** Days the reader's Hijri months run behind Umm al-Qura. Depends on the device, so use it only after mounting where the page is server-rendered. */
export function useMoonShift(): MoonShift {
  const tz = usePrayerPrefs((s) => s.tz)
  const setting = useMoonSetting()
  return resolveMoonShift(setting, tz ?? deviceZone())
}

/** the same outside React (notifications, widgets) */
export const getMoonShift = (): MoonShift => resolveMoonShift(useWorship.getState().prefs.moon?.[0], usePrayerPrefs.getState().tz ?? deviceZone())

export function setMoonSetting(v: MoonSetting) {
  const s = useWorship.getState()
  // picking "automatic" without ever having chosen changes nothing, so nothing is stored or synced
  if (v === 'auto' && !s.prefs.moon) return
  s.setPref('moon', v)
}

/** calls back when the offset itself changes, whatever caused it */
export function onMoonShift(f: () => void): () => void {
  let last = getMoonShift()
  const check = () => {
    const next = getMoonShift()
    if (next === last) return
    last = next
    f()
  }
  const offs = [useWorship.subscribe(check), usePrayerPrefs.subscribe(check)]
  return () => offs.forEach((o) => o())
}
