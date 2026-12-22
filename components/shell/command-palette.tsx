'use client'
import { useEffect } from 'react'
import { useUi } from '@/lib/stores/ui'
import { useWhenIdle } from '@/hooks/use-when-idle'

const loadDialog = () => import('./palette-dialog').then((m) => m.PaletteDialog)

/** Site-wide search: ⌘K / Ctrl+K or "/" opens it. The dialog is its own chunk (palette-dialog.tsx). */
export function CommandPalette() {
  const open = useUi((s) => s.paletteOpen)
  const setOpen = useUi((s) => s.setPaletteOpen)
  const Dialog = useWhenIdle(loadDialog, open)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/input|textarea|select/i.test((e.target as HTMLElement)?.tagName) && !(e.target as HTMLElement)?.isContentEditable)) {
        e.preventDefault()
        setOpen(!useUi.getState().paletteOpen)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  return Dialog ? <Dialog /> : null
}
