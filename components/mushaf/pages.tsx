import type { Metadata } from 'next'
import Link from '@/components/app-link'
import { notFound } from 'next/navigation'
import ReactDOM from 'react-dom'
import { JsonLd } from '@/components/seo/json-ld'
import { T } from '@/lib/i18n/text'
import { SurahName } from '@/lib/i18n/surah-name'
import { getMushafPage, isMushafPage, MUSHAF_PAGES, pageAyahs, pageOfJuz, pageOfSurah } from '@/lib/mushaf/layout'
import { pageFontUrl } from '@/lib/mushaf/fonts'
import { getPageVerses } from '@/lib/mushaf/server'
import { chapters, surahNamesBn, toBanglaDigits } from '@/lib/quran/chapters'
import { breadcrumbLd } from '@/lib/reader/seo'
import { publisherRef, quranBookRef, surahChapterRef } from '@/lib/seo/structured'
import { absoluteUrl, site } from '@/lib/site'
import { MushafBook } from './book'

export type MushafProps = { params: Promise<{ page: string }> }

/** Prerendered at build: the first page of every juz and surah opening. The other pages are generated on first visit and kept. */
export function mushafParams() {
  const s = new Set<number>([1, 2])
  for (let j = 1; j <= 30; j++) s.add(pageOfJuz(j))
  for (const c of chapters) s.add(pageOfSurah(c.id))
  return [...s].sort((a, b) => a - b).map((p) => ({ page: String(p) }))
}

const parse = (s: string) => (/^[1-9]\d{0,2}$/.test(s) && isMushafPage(+s) ? +s : null)

const range = (page: number) => {
  const a = pageAyahs(page)
  return `${a[0].key} to ${a[a.length - 1].key}`
}

export async function mushafMeta({ params }: MushafProps): Promise<Metadata> {
  const n = parse((await params).page)
  if (!n) return {}
  const { surahs, juz } = getMushafPage(n)
  const names = surahs.map((s) => chapters[s - 1].nameSimple)
  const title = `Quran Page ${n} – ${names.slice(0, 3).join(', ')} | কুরআন পৃষ্ঠা ${toBanglaDigits(n)}`
  const description = `Page ${n} of the 604-page Madani mushaf: Surah ${names.join(', ')}, ayahs ${range(n)}, Juz ${juz}. Read it as a printed page that turns like paper, with Arabic text, English and Bangla translation, tafsir and recitation.`
  const path = `/mushaf/${n}`
  return {
    title: { absolute: title },
    description,
    keywords: [`Quran page ${n}`, `mushaf page ${n}`, 'Madani mushaf 15 lines', `কুরআন পৃষ্ঠা ${toBanglaDigits(n)}`, ...surahs.slice(0, 2).map((s) => `সূরা ${surahNamesBn[s - 1]}`)],
    alternates: { canonical: path },
    pagination: { previous: n > 1 ? `/mushaf/${n - 1}` : undefined, next: n < MUSHAF_PAGES ? `/mushaf/${n + 1}` : undefined },
    openGraph: { type: 'article', title, description, url: path, siteName: site.name },
  }
}

export const mushafIndexMeta: Metadata = {
  title: { absolute: `Read the Quran as a Book – Madani Mushaf, 604 Pages | কুরআন মাজিদ বই আকারে` },
  description: 'The complete Quran as a printed book: 604 pages of the 15-line Madani mushaf, with pages that turn under your finger. Tap an ayah for its English or Bangla translation, tafsir and recitation.',
  keywords: ['Quran book online', 'mushaf online', 'Madani mushaf', '15 line Quran', 'Quran 604 pages', 'কুরআন শরীফ পড়ুন', 'مصحف المدينة'],
  alternates: { canonical: '/mushaf' },
  openGraph: { type: 'website', title: 'Read the Quran as a Book', description: 'The 604-page Madani mushaf with pages that turn like paper.', url: '/mushaf', siteName: site.name },
}

function preloadFont(page: number) {
  ReactDOM.preload(pageFontUrl(page), { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })
}

export async function MushafPageView({ params }: MushafProps) {
  const n = parse((await params).page)
  if (!n) notFound()
  const verses = await getPageVerses(n)
  const { surahs, juz } = getMushafPage(n)
  preloadFont(n)
  const url = absoluteUrl(`/mushaf/${n}`)
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      '@id': `${url}#page`,
      name: `Quran page ${n}`,
      alternateName: [`مصحف المدينة، صفحة ${n}`, `কুরআন পৃষ্ঠা ${toBanglaDigits(n)}`],
      description: `Ayahs ${range(n)}, Juz ${juz}`,
      url,
      position: n,
      pagination: String(n),
      inLanguage: ['ar', 'en', 'bn'],
      isPartOf: quranBookRef('en'),
      about: surahs.map((s) => surahChapterRef(s)),
      publisher: publisherRef(),
    },
    breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Quran', path: '/quran' }, { name: 'Mushaf', path: '/mushaf' }, { name: `Page ${n}`, path: `/mushaf/${n}` }]),
  ]
  return (
    <>
      <JsonLd data={ld} />
      <MushafBook page={n} verses={verses} />
    </>
  )
}

export async function MushafIndexView() {
  const verses = await getPageVerses(1)
  const ld = [
    { '@context': 'https://schema.org', ...quranBookRef('en'), numberOfPages: MUSHAF_PAGES, bookFormat: 'https://schema.org/EBook', url: absoluteUrl('/mushaf'), publisher: publisherRef() },
    breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Quran', path: '/quran' }, { name: 'Mushaf', path: '/mushaf' }]),
  ]
  const chip = 'rounded-full border bg-card/70 px-3 py-1.5 text-sm transition hover:border-primary/40 hover:text-primary'
  return (
    <>
      <JsonLd data={ld} />
      <MushafBook page={1} verses={verses} resume />
      <section className="mx-auto max-w-[1000px] px-4 pb-32 sm:px-6">
        <h2 className="font-display text-2xl font-semibold"><T en="Open the book at a juz" bn="পারা ধরে খুলুন" ar="افتح المصحف على جزء" /></h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => <Link key={j} prefetch={false} href={`/mushaf/${pageOfJuz(j)}`} className={chip}><T en="Juz" bn="পারা" ar="الجزء" /> {j}</Link>)}
        </div>
        <h2 className="mt-10 font-display text-2xl font-semibold"><T en="Open the book at a surah" bn="সূরা ধরে খুলুন" ar="افتح المصحف على سورة" /></h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {chapters.map((c) => <Link key={c.id} prefetch={false} href={`/mushaf/${pageOfSurah(c.id)}`} className={chip}>{c.id}. <SurahName id={c.id} /></Link>)}
        </div>
      </section>
    </>
  )
}
