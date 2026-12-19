import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { useAppStore } from '@shared/lib/store'
import { useDhikr } from '@shared/lib/stores/dhikr'
import { haptic } from '@/lib/haptics'
import { PRESETS, type TasbihPreset } from './presets'

export type TapResult = 'tick' | 'milestone' | 'complete' | 'again'
interface Prog {
  step: number
  count: number
}

/**
 * Tasbih state. Counting is local (instant, no store write per tap); the shared persisted stores
 * (`useDhikr` progress, `useAppStore.addDhikrSession`) are flushed ~1 s after the last tap, when the
 * preset changes, when the app backgrounds and on unmount — so totals sync without jank.
 */
export function useTasbih() {
  const presetId = useDhikr((s) => s.presetId)
  const targets = useDhikr((s) => s.targets)
  const setPreset = useDhikr((s) => s.setPreset)
  const setTargetStore = useDhikr((s) => s.setTarget)
  const preset: TasbihPreset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0]
  const multi = preset.steps.length > 1

  const [prog, setProg] = useState<Prog>(() => useDhikr.getState().progress[preset.id] ?? { step: 0, count: 0 })
  const progRef = useRef(prog)
  const pending = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const presetRef = useRef(preset.id)
  useLayoutEffect(() => {
    presetRef.current = preset.id
  }, [preset.id])

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    if (pending.current !== 0) {
      useAppStore.getState().addDhikrSession(pending.current)
      pending.current = 0
    }
    useDhikr.getState().setProgress(presetRef.current, progRef.current)
  }, [])
  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(flush, 900)
  }, [flush])

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st !== 'active' && flush())
    return () => {
      sub.remove()
      flush()
    }
  }, [flush])

  const commit = (p: Prog) => {
    progRef.current = p
    setProg(p)
    schedule()
  }

  const step = preset.steps[Math.min(prog.step, preset.steps.length - 1)]
  const target = multi ? step.target : (targets[preset.id] ?? step.target)
  const done = target > 0 && prog.count >= target
  const lastStep = prog.step >= preset.steps.length - 1

  const tap = (): TapResult => {
    const cur = progRef.current
    const st = preset.steps[Math.min(cur.step, preset.steps.length - 1)]
    const target = multi ? st.target : (targets[preset.id] ?? st.target)
    const lastStep = cur.step >= preset.steps.length - 1
    if (target > 0 && cur.count >= target) {
      pending.current += 1
      commit({ step: 0, count: 1 })
      haptic.firm()
      return 'again'
    }
    const next = cur.count + 1
    pending.current += 1
    if (target > 0 && next >= target) {
      haptic.success()
      if (multi && !lastStep) commit({ step: cur.step + 1, count: 0 })
      else commit({ step: cur.step, count: next })
      return 'complete'
    }
    if (next === 33 || next === 99 || next === 100 || (target === 0 && next % 33 === 0)) {
      haptic.success()
      commit({ step: cur.step, count: next })
      return 'milestone'
    }
    haptic.firm()
    commit({ step: cur.step, count: next })
    return 'tick'
  }

  const undo = () => {
    const cur = progRef.current
    if (cur.count > 0) {
      pending.current -= 1
      commit({ ...cur, count: cur.count - 1 })
    } else if (cur.step > 0) {
      const prev = preset.steps[cur.step - 1]
      commit({ step: cur.step - 1, count: Math.max(0, prev.target - 1) })
    } else return
    haptic.tap()
  }

  const reset = () => {
    commit({ step: 0, count: 0 })
    haptic.warn()
  }

  const choosePreset = (id: string) => {
    if (id === preset.id) return
    flush()
    const p = useDhikr.getState().progress[id] ?? { step: 0, count: 0 }
    progRef.current = p
    presetRef.current = id
    setProg(p)
    setPreset(id)
  }

  const setTarget = (n: number) => {
    setTargetStore(preset.id, n)
    haptic.select()
  }

  return { preset, step, prog, target, done, multi, lastStep, tap, undo, reset, choosePreset, setTarget }
}
