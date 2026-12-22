import type { Metadata } from 'next'
import { WorshipView } from '@/components/worship/worship-view'
import { absoluteUrl } from '@/lib/site'

const title = 'My Worship — Private Prayer, Fasting and Qada Tracker | আমার আমল'
const description =
  'Mark the five daily prayers, keep a count of make-up (qada) prayers and fasts, log voluntary fasts and small daily deeds. Private, gentle, free, with excused days that never break your streak.'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: ['prayer tracker', 'salah tracker', 'qada calculator', 'missed prayers', 'fasting tracker', 'নামাজ ট্র্যাকার', 'কাজা নামাজের হিসাব', 'আমার আমল'],
  alternates: { canonical: '/worship' },
  openGraph: { title, description, url: absoluteUrl('/worship'), type: 'website' },
}

export default function WorshipPage() {
  return <WorshipView />
}
