import { clock } from '../../lib/format'

/** A fixed-time local notification that opens a screen when tapped (same shape as the daily "Ayah of the day"). */
export interface PlannedExtra {
  id: string
  key: string
  fireAt: number
  title: string
  body: string
  url: string
  channelId: string
}

const pad = (n: number) => String(n).padStart(2, '0')
export const ymdCompact = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

/** "6:12 PM" / "সন্ধ্যা ৬:১২" / "٦:١٢ م" in the saved time zone */
export const clockLabel = (ms: number, lang: 'en' | 'bn' | 'ar', tz?: string | null) => clock(ms, tz, lang)
