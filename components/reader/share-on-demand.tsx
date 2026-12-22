'use client'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import { useReaderUi } from '@/lib/reader/ui-store'

const ShareImagePanel = dynamic(() => import('./share-image-panel').then((m) => m.ShareImagePanel), { ssr: false })

/** The "share as image" sheet (canvas renderer, card themes), downloaded the first time it is opened. */
export function ShareOnDemand() {
  const on = useReaderUi((s) => !!s.shareKey)
  const [mounted, setMounted] = useState(false)
  if (on && !mounted) setMounted(true)
  return mounted ? <ShareImagePanel /> : null
}
