/**
 * Type anchor + web fallback for the "Ayah of the day" widget. Metro picks ayah-of-day.ios.tsx
 * (timeline of AyahWidgetProps) / ayah-of-day.android.tsx (one AyahWidgetDayProps snapshot) on device.
 */
import { createWidget } from 'expo-widgets'
import type { AyahWidgetDayProps, AyahWidgetProps } from '@/features/native/model'

const AyahOfDayWidget = (_props: AyahWidgetProps | AyahWidgetDayProps) => {
  'widget'
  return null
}

export default createWidget<AyahWidgetProps | AyahWidgetDayProps>('AyahOfDay', AyahOfDayWidget as never)
