import { useMemo } from 'react'
import { useAppStore } from '@shared/lib/store'
import { cityLabel } from '@/lib/place-name'
import { useLang } from './use-i18n'

/** the saved city, named in the UI language (null until a location is set) */
export function useCityName() {
  const lang = useLang()
  const loc = useAppStore((s) => s.location)
  return useMemo(() => cityLabel(loc.city, lang, loc), [loc, lang])
}
