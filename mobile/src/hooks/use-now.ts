import { useCallback, useState } from 'react'
import { AppState } from 'react-native'
import { useFocusEffect } from 'expo-router'

/**
 * Current time, re-rendering every `everyMs` (aligned to the wall clock).
 * Ticks only while the screen is focused and the app is in the foreground: tabs stay mounted, so without this
 * every visited countdown would keep re-rendering behind the reader. It catches up at once on return.
 */
export function useNow(everyMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useFocusEffect(
    useCallback(() => {
      let t: ReturnType<typeof setTimeout> | undefined
      const stop = () => {
        clearTimeout(t)
        t = undefined
      }
      const schedule = () => {
        t = setTimeout(tick, everyMs - (Date.now() % everyMs) + 5)
      }
      const tick = () => {
        setNow(Date.now())
        schedule()
      }
      const start = () => {
        stop()
        tick()
      }
      if (AppState.currentState !== 'background') start()
      // 'inactive' (control centre, app switcher) keeps ticking: the screen is still visible
      const sub = AppState.addEventListener('change', (s) => (s === 'active' ? start() : s === 'background' && stop()))
      return () => {
        stop()
        sub.remove()
      }
    }, [everyMs]),
  )
  return now
}
