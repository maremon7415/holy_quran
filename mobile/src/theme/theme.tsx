import { createContext, useContext, useMemo, type PropsWithChildren } from 'react'
import { Platform, useColorScheme } from 'react-native'
import { useAppSettings } from '@/stores/app-settings'
import { palettes, type Palette, type ThemeName } from './palettes'

export interface Theme {
  name: ThemeName
  c: Palette
  dark: boolean
  /** soft elevation that reads on every palette */
  shadow: (level?: 1 | 2 | 3) => object
}

const NO_SHADOW = {}

function build(name: ThemeName): Theme {
  const c = palettes[name]
  return {
    name,
    c,
    dark: c.dark,
    shadow: (level = 1) => {
      // Android: blurred boxShadow is drawn per frame; on list rows the faint level-1 shadow costs scroll
      // smoothness for an edge the card's border already draws, so it's skipped there.
      if (Platform.OS === 'android' && level === 1) return NO_SHADOW
      const a = c.dark ? [0.35, 0.45, 0.55][level - 1] : [0.06, 0.1, 0.16][level - 1]
      const r = [10, 18, 32][level - 1]
      return {
        boxShadow: `0px ${[2, 6, 14][level - 1]}px ${r}px rgba(${c.shadow},${a})`,
      }
    },
  }
}

const cache = Object.fromEntries(Object.keys(palettes).map((k) => [k, build(k as ThemeName)])) as Record<ThemeName, Theme>
const ThemeCtx = createContext<Theme>(cache.light)

export function useResolvedThemeName(): ThemeName {
  const scheme = useColorScheme()
  const pref = useAppSettings((s) => s.theme)
  const light = useAppSettings((s) => s.systemLight)
  const dark = useAppSettings((s) => s.systemDark)
  if (pref !== 'system') return pref
  return scheme === 'dark' ? dark : light
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const name = useResolvedThemeName()
  const value = useMemo(() => cache[name], [name])
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>
}

export const useTheme = () => useContext(ThemeCtx)
export const themeFor = (name: ThemeName) => cache[name]
