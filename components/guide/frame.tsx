import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Breadcrumbs, type Crumb } from '@/components/seo/breadcrumbs'
import { CiteThis } from '@/components/seo/cite-this'
import { JsonLd } from '@/components/seo/json-ld'
import { articleLd, faqLd } from '@/lib/content/seo'
import { twin } from '@/lib/guide/links'
import { Labelled } from '@/lib/i18n/labelled'
import { lt } from '@/lib/i18n/lt'
import type { Locale } from '@/lib/i18n/routes'
import { pick } from '@/lib/i18n/t'
import { absoluteUrl } from '@/lib/site'
import type { L } from '@/data/guide/types'
import { SectionRail } from './section-rail'

export const guideShell = 'mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-16'
export const guideCrumb: Record<Locale, string> = { en: 'Guide', bn: 'গাইড' }
export const h2 = 'font-display text-balance text-[26px] font-semibold leading-tight tracking-tight sm:text-3xl'

/** Quiet reminder on every guide and story. */
export function GuideNote({ locale }: { locale: Locale }) {
  return (
    <p data-scholar-note className="mt-14 max-w-[72ch] border-t border-border pt-5 text-[15px] leading-relaxed text-muted-foreground">
      {lt(locale, {
        en: 'This is a summary, not a fatwa. The Hanafi position comes first because most of our readers follow it; the other schools are equally respected. For your own case, ask a qualified scholar near you.',
        bn: 'এটি সারসংক্ষেপ, ফতোয়া নয়। আমাদের অধিকাংশ পাঠক হানাফী বলে সেই মত আগে দেওয়া হয়েছে; অন্য মাযহাবও সমান সম্মানের। নিজের বিশেষ অবস্থায় কাছের যোগ্য আলেমকে জিজ্ঞাসা করুন।',
        ar: 'هذا ملخّص وليس فتوى. قُدِّم قول الحنفية لأن أكثر قرّائنا عليه، وسائر المذاهب محلّ احترام. وفي حالتك الخاصة اسأل عالمًا مؤهلًا قريبًا منك.',
      })}
    </p>
  )
}

/** Head, contents rail, article, FAQ, note and citation: shared by guide and prophet pages. */
export function ArticleFrame({ locale, path, crumbs, title, description, keywords, about, ld = [], hero, toc, faqs = [], children, after }: {
  locale: Locale
  path: string
  crumbs: Crumb[]
  title: string
  description: string
  keywords?: string[]
  about: string
  ld?: Record<string, unknown>[]
  hero: ReactNode
  toc: { id: string; label: L }[]
  faqs?: { q: L; a: L }[]
  children: ReactNode
  after?: ReactNode
}) {
  const inLanguage = locale === 'bn' ? 'bn' : 'en'
  const items = faqs.length ? [...toc, { id: 'faq', label: FAQ_TITLE }] : toc
  return (
    <div className={guideShell}>
      <JsonLd data={[
        articleLd({ headline: title, description, path: twin(locale, path), image: locale === 'bn' ? '/bn/opengraph-image' : '/opengraph-image', keywords, inLanguage, about }),
        ...(faqs.length ? [faqLd(faqs.map((f) => ({ q: pick(locale, f.q), a: pick(locale, f.a) })), inLanguage)] : []),
        ...ld,
      ]} />
      <Breadcrumbs locale={locale} items={crumbs} className="mb-6" />
      {hero}
      <div className="mt-8 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-14">
        <div><SectionRail items={items} /></div>
        <article className="min-w-0">
          <Labelled as="nav" label={{ en: 'On this page', bn: 'এই পাতায়', ar: 'في هذه الصفحة' }} className="mb-10 lg:hidden">
            <ol className="columns-2 gap-x-6 border-y border-border py-3 text-[15px]">
              {items.map((i) => <li key={i.id} className="break-inside-avoid"><a href={`#${i.id}`} className="block py-1.5 leading-snug text-primary underline decoration-border underline-offset-4">{lt(locale, i.label)}</a></li>)}
            </ol>
          </Labelled>
          <div className="space-y-14">{children}</div>
          {faqs.length > 0 && (
            <section id="faq" aria-labelledby="faq-h" className="mt-14 scroll-mt-24">
              <h2 id="faq-h" className={h2}>{lt(locale, FAQ_TITLE)}</h2>
              <div className="mt-4 max-w-[72ch] divide-y divide-border border-y border-border">
                {faqs.map((f) => (
                  <details key={f.q.en} className="group py-1">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 text-[17px] font-semibold leading-snug [&::-webkit-details-marker]:hidden">
                      <span>{lt(locale, f.q)}</span>
                      <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    <p className="pb-4 text-[16px] leading-[1.7] text-foreground/85">{lt(locale, f.a)}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
          <GuideNote locale={locale} />
          {after}
          {/* the long /bn URL must be able to break on small phones */}
          <CiteThis className="[&_dl]:grid-cols-1" locale={locale} title={title} url={absoluteUrl(twin(locale, path))} />
        </article>
      </div>
    </div>
  )
}
const FAQ_TITLE = { en: 'Questions people ask', bn: 'সচরাচর জিজ্ঞাসা', ar: 'أسئلة شائعة' }
