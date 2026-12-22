'use client'

import { ThemeProvider } from 'next-themes'
import { ReactNode, useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { Toaster } from 'sonner'
import { useReader, applyReaderPrefsToDocument } from '@/lib/stores/reader'
import { trackPlanReading } from '@/lib/stores/plans'
import { SyncRoot } from '@/components/sync/sync-root'
import { ThemeColor } from '@/components/shell/theme-color'
import { THEME_IDS } from '@/components/shell/themes'

function ReaderPrefsSync() {
  const p = useReader()
  useEffect(() => {
    applyReaderPrefsToDocument(p)
  }, [p])
  return null
}

function PlanTracker() {
  useEffect(() => trackPlanReading(), [])
  return null
}

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem themes={THEME_IDS} disableTransitionOnChange={false}>
      <MotionConfig reducedMotion="user">
        <ThemeColor />
        <ReaderPrefsSync />
        <SyncRoot />
        <PlanTracker />
        {children}
        <Toaster position="top-center" richColors closeButton />
      </MotionConfig>
    </ThemeProvider>
  )
}
