/**
 * Type anchor + web fallback for the "Next prayer" widget. Metro picks next-prayer.ios.tsx /
 * next-prayer.android.tsx on device; on web expo-widgets is a no-op stub and nothing is rendered.
 */
import { createWidget } from 'expo-widgets'
import type { PrayerWidgetProps } from '@/features/native/model'

const NextPrayerWidget = (_props: PrayerWidgetProps) => {
  'widget'
  return null
}

export default createWidget<PrayerWidgetProps>('NextPrayer', NextPrayerWidget as never)
