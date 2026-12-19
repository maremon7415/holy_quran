/**
 * Device heading for the compass. Primary: expo-location watchHeadingAsync (true north when permitted).
 * Fallback after 2.5 s of silence (or if it throws): the raw magnetometer (expo-sensors), magnetic north.
 * The continuous (unwrapped) angle is written to a Reanimated shared value so the dial turns on the UI thread.
 */
import { useEffect, useRef, useState } from 'react'
import * as Location from 'expo-location'
import { Magnetometer } from 'expo-sensors'
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated'
import { headingFromMagnetometer, norm360, smoothAngle, unwrapAngle } from './qibla'

export type HeadingStatus = 'starting' | 'live' | 'unavailable'
export type HeadingSource = 'location' | 'magnetometer' | null

export function useHeading(enabled = true) {
  const angle = useSharedValue(0) // continuous heading (can exceed 360 / go negative); the dial rotates by -angle
  const [status, setStatus] = useState<HeadingStatus>('starting')
  const [source, setSource] = useState<HeadingSource>(null)
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const [heading, setHeading] = useState(0) // 0..360, throttled, for text + haptics
  const live = useRef({ cont: 0, has: false, lastEmit: 0 })

  useEffect(() => {
    if (!enabled) return
    let dead = false
    let locSub: { remove: () => void } | null = null
    let magSub: { remove: () => void } | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const s = live.current

    const push = (raw: number, alpha: number, src: Exclude<HeadingSource, null>) => {
      if (dead || !Number.isFinite(raw)) return
      const next = s.has ? smoothAngle(s.cont, raw, alpha) : unwrapAngle(0, raw)
      if (!s.has) {
        s.has = true
        angle.value = next
        setStatus('live')
        setSource(src)
      } else {
        angle.value = withTiming(next, { duration: 110, easing: Easing.linear })
      }
      s.cont = next
      const t = Date.now()
      if (t - s.lastEmit > 90) {
        s.lastEmit = t
        setHeading(norm360(next))
      }
    }

    const startMagnetometer = async () => {
      if (dead || magSub) return
      try {
        if (!(await Magnetometer.isAvailableAsync())) throw new Error('no magnetometer')
        Magnetometer.setUpdateInterval(60)
        magSub = Magnetometer.addListener(({ x, y }) => push(headingFromMagnetometer(x, y), 0.25, 'magnetometer'))
      } catch {
        if (!dead && !s.has) setStatus('unavailable')
      }
    }

    ;(async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync()
        if (perm.status !== 'granted' && perm.canAskAgain) await Location.requestForegroundPermissionsAsync().catch(() => null)
        locSub = await Location.watchHeadingAsync((h) => {
          setAccuracy(h.accuracy)
          const raw = h.trueHeading >= 0 ? h.trueHeading : h.magHeading
          if (raw >= 0) push(raw, 0.6, 'location')
        })
      } catch {
        void startMagnetometer()
        return
      }
      timer = setTimeout(() => {
        if (!s.has) void startMagnetometer()
      }, 2500)
    })()

    return () => {
      dead = true
      clearTimeout(timer)
      locSub?.remove()
      magSub?.remove()
    }
  }, [enabled, angle])

  return { angle, heading, status, source, accuracy }
}
