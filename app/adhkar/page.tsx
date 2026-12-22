import type { Metadata } from 'next'
import { AdhkarView } from '@/components/adhkar/adhkar-view'
import { adhkarWaitScript } from '@/components/adhkar/progress'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { JsonLd } from '@/components/seo/json-ld'
import { ADHKAR_SET_INFO, adhkarFor } from '@/data/content/adhkar'
import { absoluteUrl, site } from '@/lib/site'
import { publisherRef } from '@/lib/seo/structured'

const title = 'Morning & Evening Adhkar — Hisn al-Muslim with Arabic, Transliteration & Translation | সকাল-সন্ধ্যার যিকির'
const description = 'Morning, evening and after-salah adhkar from Hisn al-Muslim with Arabic, transliteration, English and Bangla translation, sources and a tap counter that resets daily. সকাল-সন্ধ্যার যিকির ও নামাজের পরের যিকির।'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: ['morning adhkar', 'evening adhkar', 'Hisn al-Muslim', 'azkar', 'সকালের যিকির', 'সন্ধ্যার যিকির', 'أذكار الصباح والمساء'],
  alternates: { canonical: '/adhkar' },
  openGraph: { title, description, url: absoluteUrl('/adhkar'), type: 'website' },
}

export default function AdhkarPage() {
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Morning & evening adhkar',
    description,
    url: absoluteUrl('/adhkar'),
    isPartOf: { '@type': 'WebSite', name: site.name, url: site.url },
    publisher: publisherRef(),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: (['morning', 'evening', 'after-salah'] as const).map((s, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: ADHKAR_SET_INFO[s].title.en,
        url: absoluteUrl(`/adhkar?set=${s}`),
        numberOfItems: adhkarFor(s).length,
      })),
    },
  }
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: adhkarWaitScript }} />
      <JsonLd data={ld} />
      <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6"><Breadcrumbs items={[{ name: 'Adhkar', ar: 'الأذكار', href: '/adhkar' }]} /></div>
      <AdhkarView />
    </>
  )
}
