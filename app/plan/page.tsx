import type { Metadata } from 'next'
import { T } from '@/lib/i18n/text'
import { PlanHome } from '@/components/plan/plan-home'
import { UiIcon } from '@/components/ui-icon'
import { absoluteUrl } from '@/lib/site'

const title = 'Quran Reading Plan — Finish the Quran in 7, 15, 30, 60 Days or a Year | খতম পরিকল্পনা'
const description =
  'Choose a Quran reading plan (7, 15, 30 days for Ramadan, 60 days, one year, or by your own end date). Noor splits the Quran into daily portions by juz and page, tracks your progress from your reading, and helps you catch up when you fall behind.'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: ['Quran reading plan', 'khatm plan', 'finish Quran in 30 days', 'Ramadan Quran plan', 'Quran daily portion', 'কুরআন খতম পরিকল্পনা'],
  alternates: { canonical: '/plan' },
  openGraph: { title, description, url: absoluteUrl('/plan'), type: 'website' },
}

export default function PlanPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-32 pt-8 sm:px-6 lg:pb-16">
      <header className="relative mb-8 overflow-hidden rounded-[2rem] border border-border bg-card px-6 py-9 sm:px-10 sm:py-12">
        <div className="bg-pattern pointer-events-none absolute inset-0" />
        <div className="relative flex items-center gap-5">
          <UiIcon name="khatam" size={72} className="hidden sm:block" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold"><T en="Reading plans · খতম" bn="পাঠ পরিকল্পনা · খতম" ar="خطط القراءة · الختمة" /></p>
            <h1 className="mt-2 font-display text-3xl leading-tight sm:text-5xl"><T en="One portion, " bn="একটি অংশ, " ar="ورد واحد، " /><span className="text-gradient-gold"><T en="every day" bn="প্রতিদিন" ar="كل يوم" /></span></h1>
            <p className="mt-3 max-w-2xl text-muted-foreground"><T en="Pick a pace and Noor splits the Quran into daily portions, follows your reading, and re-balances the rest if you fall behind. Stored privately on this device and synced if you sign in." bn="গতি বেছে নিন; নূর কুরআনকে দৈনিক অংশে ভাগ করবে, আপনার পড়া অনুসরণ করবে এবং পিছিয়ে পড়লে বাকিটা নতুন করে সাজাবে। তথ্য আপনার ডিভাইসে থাকে, সাইন ইন করলে সিঙ্ক হয়।" ar="اختر وتيرتك فيقسّم نور القرآن إلى أوراد يومية ويتابع قراءتك ويعيد توزيع الباقي إن تأخرت. تُحفظ البيانات على جهازك وتتزامن إن سجّلت الدخول." /></p>
          </div>
        </div>
      </header>
      <PlanHome />
    </div>
  )
}
