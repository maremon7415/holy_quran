/**
 * Type anchor + non-iOS fallback for the prayer-countdown Live Activity (prayer-countdown.ios.tsx).
 * Live Activities are iOS-only; Android shows an ongoing chronometer notification instead
 * (native/PrayerCountdownModule.kt via features/native/live-countdown.ts).
 */
import { createLiveActivity } from 'expo-widgets'
import type { CountdownProps } from '@/features/native/model'

const PrayerCountdown = (_props: CountdownProps) => {
  'widget'
  return { banner: null }
}

export default createLiveActivity<CountdownProps>('PrayerCountdown', PrayerCountdown as never)
