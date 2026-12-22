import { useEffect, useMemo } from 'react'
import type { AutoDone } from '@shared/lib/worship/deeds'
import { trackAdhkar } from '@shared/lib/stores/worship'
import { progressKey, type AdhkarDay } from './day'
import { useAdhkar } from './store'

/** Home asks this at launch: the adhkar texts are only loaded once something of the set was said today */
function isFinished(s: AdhkarDay, set: 'morning' | 'evening') {
  const prefix = progressKey(set, '')
  if (!Object.keys(s.counts).some((k) => k.startsWith(prefix))) return false
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- deliberately lazy (190 KB of texts)
  const { setSummary } = require('./progress') as typeof import('./progress')
  return setSummary(s, s.day, set).complete
}

const source = {
  subscribe: (f: () => void) => useAdhkar.subscribe(f),
  finished: () => {
    const s = useAdhkar.getState()
    return { day: s.day, morning: isFinished(s, 'morning'), evening: isFinished(s, 'evening') }
  },
}
/** remembers a finished adhkar set in "My worship" (the counts themselves are cleared at midnight) */
export const useRememberAdhkar = () => useEffect(() => trackAdhkar(source), [])

/** today's finished sets, read from the adhkar store itself */
export function useAdhkarDone(): Omit<AutoDone, 'quran'> {
  const day = useAdhkar((s) => s.day)
  const counts = useAdhkar((s) => s.counts)
  return useMemo(() => {
    const on = (set: 'morning' | 'evening') => new Set(isFinished({ day, counts }, set) ? [day] : [])
    return { morning: on('morning'), evening: on('evening') }
  }, [day, counts])
}
