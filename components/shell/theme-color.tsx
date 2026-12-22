'use client'
import { useTheme } from 'next-themes'
import { useEffect } from 'react'
import { applyThemeColor } from '@/lib/theme-color'

/** Phone status bar / browser bar in the colour of the chosen reading theme (the metadata in app/layout.tsx only knows the system's light or dark). */
export function ThemeColor() {
  const { theme } = useTheme()
  useEffect(() => applyThemeColor(theme), [theme])
  return null
}
