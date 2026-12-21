import { useEffect, useMemo } from 'react'
import type { AutoDone } from '@shared/lib/worship/deeds'
import { trackAdhkar } from '@shared/lib/stores/worship'
import { setSummary } from './progress'
import { useAdhkar } from './store'

const source = {
  subscribe: (f: () => void) => useAdhkar.subscribe(f),
  finished: () => {
    const s = useAdhkar.getState()
    return { day: s.day, morning: setSummary(s, s.day, 'morning').complete, evening: setSummary(s, s.day, 'evening').complete }
  },
}
/** remembers a finished adhkar set in "My worship" (the counts themselves are cleared at midnight) */
export const useRememberAdhkar = () => useEffect(() => trackAdhkar(source), [])

/** today's finished sets, read from the adhkar store itself */
export function useAdhkarDone(): Omit<AutoDone, 'quran'> {
  const day = useAdhkar((s) => s.day)
  const counts = useAdhkar((s) => s.counts)
  return useMemo(() => {
    const on = (set: 'morning' | 'evening') => new Set(setSummary({ day, counts }, day, set).complete ? [day] : [])
    return { morning: on('morning'), evening: on('evening') }
  }, [day, counts])
}
