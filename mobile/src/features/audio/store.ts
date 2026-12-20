/**
 * Player state for the app. The *contract* is the web's player store (lib/stores/player.ts) —
 * same actions, same semantics — so the reader, mini player, full player and the hifz tools
 * can share code and behaviour with noorquran.io. The engine (./engine.ts) implements it on
 * top of expo-audio.
 *
 * - usePlayer: what should play (queue, currentKey, currentWord, status, loop…)
 * - useClock:  slow-changing position for labels (≤ 10 Hz, only when a value really changes)
 * - progress:  UI-thread mirror of the surah fraction — scrubbers/progress lines read this and
 *              never re-render React while audio plays
 * - useSleep / usePlayerPrefs: sleep timer and auto-advance, shared with the web player
 */
import { makeMutable } from 'react-native-reanimated'
import { usePlayer } from '@shared/lib/stores/player'
import { chapters } from '@shared/lib/quran/chapters'

export { usePlayer, ayahCount, useIsCurrentAyah, useCurrentWord, type PlayerState, type PlayerQueue } from '@shared/lib/stores/player'
export { useClock } from '@shared/lib/audio/clock'
export { useSleep, type SleepMode } from '@shared/lib/audio/sleep'
export { usePlayerPrefs, useLoopRun } from '@shared/lib/audio/prefs'
export { LOOP_COUNTS, SLEEP_MINUTES, MAX_GAP_SEC, formatRemaining, isPartialRange } from '@shared/lib/audio/playback-logic'

/** 0..1 over the whole surah, animated linearly between engine ticks (UI thread). */
export const progress = makeMutable(0)
/** 0..1 inside the current ayah (UI thread). */
export const ayahProgress = makeMutable(0)

export const parseKey = (key: string) => {
  const [s, a] = key.split(':').map(Number)
  return { surah: s, ayah: a }
}

/** True while something is queued (playing, paused, loading or errored). */
export const useHasQueue = () => usePlayer((s) => s.status !== 'idle' && !!s.queue)

/** Current surah number of the queue (or null). */
export const useQueueSurah = () => usePlayer((s) => s.queue?.surah ?? null)

export const isPlayingStatus = (s: string) => s === 'playing' || s === 'loading'

/** Play from an ayah to the end of the surah, or toggle if that surah is already playing from there. */
export function playOrToggle(surah: number, ayah = 1) {
  const p = usePlayer.getState()
  if (p.queue?.surah === surah && p.status !== 'idle') {
    p.toggle()
    return
  }
  p.playSurah(surah, Math.max(1, Math.min(ayah, chapters[surah - 1]?.versesCount ?? 1)))
}

/** Siri / Shortcuts "Play surah": never pauses — starts the surah unless that exact surah is already playing. */
export function playSurahAlways(surah: number, ayah = 1) {
  const p = usePlayer.getState()
  if (p.queue?.surah === surah && isPlayingStatus(p.status)) return
  p.playSurah(surah, Math.max(1, Math.min(ayah, chapters[surah - 1]?.versesCount ?? 1)))
}
