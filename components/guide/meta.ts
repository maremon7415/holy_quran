import type { Metadata } from 'next'
import { guideBySlug, prophetBySlug } from '@/lib/guide'
import { guideAlternates, guidePath, prophetPath, twin } from '@/lib/guide/links'
import { buildMeta, clip } from '@/lib/content/seo'
import { absoluteUrl } from '@/lib/site'
import { guides, prophets } from '@/data/guide'
import type { Locale } from '@/lib/i18n/routes'

type M = { title: string; description: string; keywords?: string[] }

/** buildMeta, with canonical and hreflang set here so the pairs are right with or without the BN_ROUTES entry. */
function pair(path: string, locale: Locale, m: M, type: 'website' | 'article' = 'article'): Metadata {
  const meta = buildMeta({ ...m, path, locale, type })
  return { ...meta, alternates: guideAlternates(path, locale), openGraph: { ...meta.openGraph, url: absoluteUrl(twin(locale, path)) } }
}

export const hubText: Record<Locale, M> = {
  en: { title: 'Guide to a Muslim’s Life: Prayer, Fasting, Hajj, Umrah, Family and Janazah, Step by Step', description: `${guides.length} practical guides with the source of every step: new to Islam, ghusl, every prayer, fasting, Umrah and Hajj checklists, marriage, janazah, and the 25 prophets.`, keywords: ['muslim guide', 'new muslim guide', 'how to perform umrah', 'islamic guide', 'daily sunnah'] },
  bn: { title: 'মুসলিম জীবনের গাইড: নামাজ, রোজা, হজ, ওমরাহ, পরিবার ও জানাজার নিয়ম ধাপে ধাপে', description: 'প্রতিটি ধাপের দলিলসহ সহজ গাইড: নতুন মুসলিম, গোসল, সব নামাজ, রোজা, ওমরাহ ও হজের চেকলিস্ট, বিয়ে, জানাজা এবং কুরআনের ২৫ জন নবীর কাহিনী।', keywords: ['মুসলিম গাইড', 'ইসলামিক জীবন বিধান', 'ওমরাহ করার নিয়ম', 'নামাজের নিয়ম', 'জানাজার নিয়ম'] },
}
export const prophetsText: Record<Locale, M> = {
  en: { title: 'The 25 Prophets Named in the Quran: Their Stories with Ayah References', description: 'The stories of the 25 prophets named in the Quran, from Adam to Muhammad ﷺ, told only from the Quran and authentic hadith, with a link to every passage.', keywords: ['prophets in the quran', '25 prophets', 'stories of the prophets', 'qisas al anbiya'] },
  bn: { title: 'কুরআনে বর্ণিত ২৫ জন নবীর নাম ও কাহিনী (আয়াতসহ)', description: 'আদম আ. থেকে মুহাম্মাদ ﷺ পর্যন্ত কুরআনে নাম আসা ২৫ জন নবীর কাহিনী, শুধু কুরআন ও সহীহ হাদিস থেকে, প্রতিটি অংশের আয়াতসহ।', keywords: ['২৫ জন নবীর নাম', 'নবীদের কাহিনী', 'কাসাসুল আম্বিয়া', 'কুরআনে নবীদের নাম'] },
}

export const hubMeta = (locale: Locale) => pair('/guide', locale, hubText[locale], 'website')
export const prophetsMeta = (locale: Locale) => pair(prophetPath(), locale, prophetsText[locale], 'website')

export type SlugProps = { params: Promise<{ slug: string }> }

export async function guideMeta(locale: Locale, { params }: SlugProps): Promise<Metadata> {
  const g = guideBySlug((await params).slug)
  return g ? pair(guidePath(g.slug), locale, { ...g.meta[locale], keywords: g.keywords }) : {}
}
export const prophetText = (locale: Locale, slug: string): M => {
  const p = prophetBySlug(slug)!
  return locale === 'bn'
    ? { title: `${p.name.bn} ${p.slug === 'muhammad' ? '(সা.)' : '(আ.)'} এর কাহিনী: কুরআনের আয়াতসহ`, description: clip(`${p.blurb.bn} ${p.parts.map((x) => x.title.bn).join(', ')}। কুরআনের আয়াত ও সহীহ হাদিস থেকে।`), keywords: p.keywords }
    : { title: `Prophet ${p.name.en}${p.aka && p.aka !== p.name.en && !p.aka.startsWith('often') ? ` (${p.aka})` : ''}${p.slug === 'muhammad' ? ' ﷺ' : ''} in the Quran: His Story with Ayahs`, description: clip(`${p.blurb.en} ${p.parts.map((x) => x.title.en).join(', ')}. Told from the Quran and authentic hadith.`), keywords: p.keywords }
}
export async function prophetMeta(locale: Locale, { params }: SlugProps): Promise<Metadata> {
  const { slug } = await params
  return prophetBySlug(slug) ? pair(prophetPath(slug), locale, prophetText(locale, slug)) : {}
}

export const guideParams = () => guides.map((g) => ({ slug: g.slug }))
export const prophetParams = () => prophets.map((p) => ({ slug: p.slug }))
