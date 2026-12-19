import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

/** Current time, re-rendering every `everyMs` (aligned to the wall clock) and on app foreground. */
export function useNow(everyMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const tick = () => {
      setNow(Date.now())
      t = setTimeout(tick, everyMs - (Date.now() % everyMs) + 5)
    }
    t = setTimeout(tick, everyMs - (Date.now() % everyMs) + 5)
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setNow(Date.now()))
    return () => {
      clearTimeout(t)
      sub.remove()
    }
  }, [everyMs])
  return now
}
