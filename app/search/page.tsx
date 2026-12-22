import Link from '@/components/app-link'
import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { PageHero, pageShell } from '@/components/content/page-hero'
import { SearchMarked } from '@/components/content/search-marked'
import { Reveal } from '@/components/content/reveal'
import { pageToRef, searchQuran, type SearchLang } from '@/lib/quran/search'
import { chapters, juzHref, readerHref, surahHref, toArabicDigits } from '@/lib/quran/chapters'
import { matchTopics, parseSearchIntents, type SearchIntent } from '@/lib/quran/search-core'
import { getJuzName } from '@/lib/reader/juz'
import { buildMeta } from '@/lib/content/seo'
import { topics } from '@/data/content/topics'
import { lt } from '@/lib/i18n/lt'
import { T } from '@/lib/i18n/text'
import { SurahName } from '@/lib/i18n/surah-name'
import { SearchBox } from '@/components/content/search-box'

type SP = Promise<{ q?: string | string[]; limit?: string | string[]; surah?: string | string[]; juz?: string | string[]; lang?: string | string[]; exact?: string | string[]; view?: string | string[] }>
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? ''
const STEP = 20

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const q = one((await searchParams).q).trim()
  if (!q) {
    return buildMeta({ title: 'Search the Quran in Arabic, English & Bangla | কুরআন অনুসন্ধান', description: 'Search all 6,236 verses of the Quran by word or phrase in Arabic, English or Bangla.', path: '/search', noindex: true })
  }
  return buildMeta({ title: `“${q}” in the Quran: Search Results | কুরআনে অনুসন্ধান`, description: `Verses of the Quran matching “${q}”, with Arabic text and English and Bangla translation.`, path: `/search?q=${encodeURIComponent(q)}`, noindex: true })
}

const suggestions = ['patience', 'mercy', 'forgive', 'paradise', 'prayer', 'light', 'সবর', 'দয়া', 'رحمة', 'صبر']
/** Suggestions are search queries, so they stay in their own script. */

const chip = (on: boolean) => `shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-accent'}`

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const q = one(sp.q).trim().slice(0, 200)
  const limit = Math.min(Math.max(parseInt(one(sp.limit)) || STEP, STEP), 200)
  const inRange = (v: string, max: number) => { const n = parseInt(v); return n >= 1 && n <= max ? n : 0 }
  const surah = inRange(one(sp.surah), 114)
  const juz = inRange(one(sp.juz), 30)
  const exact = one(sp.exact) === '1'
  const langParam = one(sp.lang)
  const lang: SearchLang = langParam === 'ar' || langParam === 'en' || langParam === 'bn' ? langParam : 'auto'
  const grouped = one(sp.view) === 'surah'

  const intents = q ? parseSearchIntents(q) : []
  const topicHits = q.length >= 2 ? matchTopics(q, topics, 6) : []
  // A page jump lands on the first ayah of that mushaf page.
  const pageRefs = new Map<number, { surah: number; ayah: number }>()
  for (const i of intents) if (i.kind === 'page') { const r = await pageToRef(i.page); if (r) pageRefs.set(i.page, r) }

  let total = 0
  let hits: Awaited<ReturnType<typeof searchQuran>>['hits'] = []
  let facets: { id: number; n: number }[] = []
  let juzFacets: { juz: number; n: number }[] = []
  if (q.length >= 2) {
    const res = await searchQuran(q, 800, { surah: surah || undefined, juz: juz || undefined, lang, exact })
    total = res.total
    hits = res.hits
    facets = (res.facets?.surahs ?? []).slice(0, 14)
    juzFacets = res.facets?.juzs ?? []
  }
  const ordered = grouped ? [...hits].sort((a, b) => a.surah - b.surah || a.ayah - b.ayah) : hits
  const shown = ordered.slice(0, limit)
  const groups: { surah: number; items: typeof shown }[] = []
  if (grouped) for (const h of shown) { const g = groups[groups.length - 1]; if (g && g.surah === h.surah) g.items.push(h); else groups.push({ surah: h.surah, items: [h] }) }
  const groupTotals = new Map<number, number>()
  if (grouped) for (const h of ordered) groupTotals.set(h.surah, (groupTotals.get(h.surah) ?? 0) + 1)

  const qs = (extra: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    const merged: Record<string, string | number | undefined> = { surah: surah || undefined, juz: juz || undefined, lang: lang === 'auto' ? undefined : lang, exact: exact ? 1 : undefined, view: grouped ? 'surah' : undefined, ...extra }
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, String(v))
    return `/search?${p.toString()}`
  }
  const showEn = lang === 'auto' || lang === 'en'
  const showBn = lang === 'auto' || lang === 'bn'

  const renderHit = (h: (typeof hits)[number], i: number, showSurahTag = true) => (
    <li key={h.key}>
      <Reveal delay={Math.min(i, 5) * 0.03}>
        <article className="card-soft rounded-3xl p-5">
          <header className="mb-3 flex items-center justify-between gap-2">
            <Link href={surahHref(h.surah, h.ayah)} className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:bg-primary hover:text-primary-foreground">
              {showSurahTag && <><span lang="ar" className="font-arabic text-sm">{chapters[h.surah - 1].nameArabic}</span> <SurahName id={h.surah} /> </>}{h.surah}:{h.ayah}
            </Link>
            <Link href={readerHref(h.surah, h.ayah)} className="text-xs font-medium text-muted-foreground hover:text-primary">{lt(undefined, { en: 'Read in context', bn: 'প্রসঙ্গসহ পড়ুন', ar: 'اقرأ في سياقها' })} <span aria-hidden className="inline-block rtl:rotate-180">→</span></Link>
          </header>
          <p lang="ar" dir="rtl" className="quran-text text-right text-[26px] leading-[2.1]"><SearchMarked text={h.ar} query={q} exact={exact} /> <span className="ayah-marker">{toArabicDigits(h.ayah)}</span></p>
          {showEn && <p data-tr="en" lang="en" className="mt-3 text-[15px] leading-relaxed text-foreground/90"><SearchMarked text={h.en} query={q} exact={exact} /></p>}
          {showBn && <p data-tr="bn" lang="bn" className="font-bangla mt-2 text-[15px] leading-relaxed text-foreground/90"><SearchMarked text={h.bn} query={q} exact={exact} /></p>}
        </article>
      </Reveal>
    </li>
  )

  const goCard = (i: SearchIntent, k: number) => {
    const base = 'card-soft lift flex items-center justify-between gap-3 rounded-3xl p-4'
    if (i.kind === 'verse') {
      return (
        <Link key={k} href={readerHref(i.surah, i.from)} className={base}>
          <span><span className="text-xs text-muted-foreground">{lt(undefined, { en: 'Go to verse', bn: 'আয়াতে যান', ar: 'انتقل إلى الآية' })}</span><span className="block font-semibold"><SurahName id={i.surah} /> {i.surah}:{i.from}{i.to > i.from ? `–${i.to}` : ''}</span></span>
          <span lang="ar" className="font-arabic text-2xl">{chapters[i.surah - 1].nameArabic}</span>
        </Link>
      )
    }
    if (i.kind === 'surah') {
      return (
        <Link key={k} href={surahHref(i.surah)} className={base}>
          <span><span className="text-xs text-muted-foreground">{lt(undefined, { en: 'Go to surah', bn: 'সূরায় যান', ar: 'انتقل إلى السورة' })}</span><span className="block font-semibold">{i.surah}. <SurahName id={i.surah} /></span></span>
          <span lang="ar" className="font-arabic text-2xl">{chapters[i.surah - 1].nameArabic}</span>
        </Link>
      )
    }
    if (i.kind === 'juz') {
      const jn = getJuzName(i.juz)
      return (
        <Link key={k} href={juzHref(i.juz)} className={base}>
          <span><span className="text-xs text-muted-foreground">{lt(undefined, { en: 'Go to juz', bn: 'পারায় যান', ar: 'انتقل إلى الجزء' })}</span><span className="block font-semibold">{lt(undefined, { en: `Juz ${i.juz}`, bn: `পারা ${i.juz}`, ar: `الجزء ${i.juz}` })}</span></span>
          <span lang="ar" className="font-arabic text-xl">{jn?.ar}</span>
        </Link>
      )
    }
    const r = pageRefs.get(i.page) ?? { surah: i.surah, ayah: 0 }
    return (
      <Link key={k} href={readerHref(r.surah, r.ayah || undefined)} className={base}>
        <span><span className="text-xs text-muted-foreground">{lt(undefined, { en: 'Go to page', bn: 'পৃষ্ঠায় যান', ar: 'انتقل إلى الصفحة' })}</span><span className="block font-semibold">{lt(undefined, { en: `Page ${i.page}`, bn: `পৃষ্ঠা ${i.page}`, ar: `صفحة ${i.page}` })} · <SurahName id={r.surah} />{r.ayah ? ` ${r.surah}:${r.ayah}` : ''}</span></span>
        <span lang="ar" className="font-arabic text-2xl">{chapters[r.surah - 1].nameArabic}</span>
      </Link>
    )
  }

  return (
    <div className={pageShell}>
      <Breadcrumbs items={[{ name: 'Search', ar: 'بحث', href: '/search' }]} className="mb-4" />
      <PageHero eyebrow={<>{lt(undefined, { en: 'Search', bn: 'অনুসন্ধান', ar: 'بحث' })}</>} icon="search" title={q ? <>{lt(undefined, { en: 'Results for', bn: 'ফলাফল:', ar: 'نتائج' })} “{q}”</> : lt(undefined, { en: 'Search the Quran', bn: 'কুরআনে অনুসন্ধান', ar: 'ابحث في القرآن' })} subtitle={<>{lt(undefined, { en: 'Search by word or phrase in Arabic, English or Bangla, or jump straight to a verse (2:255), a juz or a surah. Diacritics and spelling variants are ignored.', bn: 'আরবি, ইংরেজি বা বাংলায় শব্দ বা বাক্যাংশ খুঁজুন, অথবা সরাসরি আয়াত (২:২৫৫), পারা বা সূরায় যান। হরকত ও বানানের ভিন্নতা উপেক্ষিত হয়।', ar: 'ابحث بكلمة أو عبارة بالعربية أو الإنجليزية أو البنغالية، أو انتقل مباشرة إلى آية (٢:٢٥٥) أو جزء أو سورة. تُهمل الحركات وتنويعات الإملاء.' })}</>}>
        <SearchBox key={q} q={q} exact={exact} lang={lang} />
      </PageHero>

      {intents.length > 0 && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {intents.map(goCard)}
        </div>
      )}

      {topicHits.length > 0 && (
        <section className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{lt(undefined, { en: 'Related topics', bn: 'সম্পর্কিত বিষয়', ar: 'مواضيع ذات صلة' })}</p>
          <div className="flex flex-wrap gap-2">
            {topicHits.map((t) => <Link key={t.slug} href={`/topics/${t.slug}`} className="lift rounded-full border border-border bg-card px-4 py-2 text-sm hover:bg-accent"><span className="capitalize"><T en={t.en} bn={t.bn} ar={t.ar} /></span></Link>)}
          </div>
        </section>
      )}

      {q.length >= 2 && (
        <>
          <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
            <strong className="text-foreground">{total.toLocaleString()}</strong> {lt(undefined, { en: total === 1 ? 'verse found' : 'verses found', bn: 'টি আয়াত পাওয়া গেছে', ar: total === 1 ? 'آية مطابقة' : 'آيات مطابقة' })}{surah ? <> · {lt(undefined, { en: 'in', bn: 'সূরা', ar: 'في' })} <strong className="text-foreground"><SurahName id={surah} /></strong></> : null}{juz ? <> · {lt(undefined, { en: `juz ${juz}`, bn: `পারা ${juz}`, ar: `الجزء ${juz}` })}</> : null}
          </p>

          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            <Link href={qs({ view: undefined, limit: undefined })} className={chip(!grouped)}>{lt(undefined, { en: 'Best match', bn: 'সেরা মিল', ar: 'الأفضل مطابقة' })}</Link>
            <Link href={qs({ view: 'surah', limit: undefined })} className={chip(grouped)}>{lt(undefined, { en: 'Group by surah', bn: 'সূরা অনুযায়ী', ar: 'حسب السورة' })}</Link>
            <Link href={qs({ exact: exact ? undefined : 1, limit: undefined })} className={chip(exact)}>{lt(undefined, { en: 'Exact words', bn: 'হুবহু শব্দ', ar: 'كلمات تامة' })}</Link>
          </div>

          {facets.length > 1 || surah ? (
            <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
              <Link href={qs({ surah: undefined, limit: undefined })} className={chip(!surah)}>{lt(undefined, { en: 'All surahs', bn: 'সব সূরা', ar: 'كل السور' })}</Link>
              {facets.map((f) => (
                <Link key={f.id} href={qs({ surah: f.id, limit: undefined })} className={chip(surah === f.id)}>
                  <SurahName id={f.id} /> <span className="text-muted-foreground">{f.n}</span>
                </Link>
              ))}
            </div>
          ) : null}
          {juzFacets.length > 1 || juz ? (
            <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
              <Link href={qs({ juz: undefined, limit: undefined })} className={chip(!juz)}>{lt(undefined, { en: 'All juz', bn: 'সব পারা', ar: 'كل الأجزاء' })}</Link>
              {juzFacets.map((f) => (
                <Link key={f.juz} href={qs({ juz: f.juz, limit: undefined })} className={chip(juz === f.juz)}>
                  {lt(undefined, { en: `Juz ${f.juz}`, bn: `পারা ${f.juz}`, ar: `جزء ${f.juz}` })} <span className="text-muted-foreground">{f.n}</span>
                </Link>
              ))}
            </div>
          ) : null}

          {grouped ? (
            <div className="mt-5 space-y-6">
              {groups.map((g) => (
                <section key={g.surah} aria-labelledby={`g-${g.surah}`}>
                  <h2 id={`g-${g.surah}`} className="font-display mb-2 flex items-baseline gap-2 text-lg font-semibold">
                    <Link href={surahHref(g.surah)} className="hover:text-primary"><SurahName id={g.surah} /></Link>
                    <span lang="ar" className="font-arabic text-base text-muted-foreground">{chapters[g.surah - 1].nameArabic}</span>
                    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">{groupTotals.get(g.surah)}</span>
                  </h2>
                  <ol className="space-y-3">{g.items.map((h, i) => renderHit(h, i, false))}</ol>
                </section>
              ))}
            </div>
          ) : (
            <ol className="mt-5 space-y-3">{shown.map((h, i) => renderHit(h, i))}</ol>
          )}

          {ordered.length > shown.length && limit < 200 && (
            <div className="mt-6 text-center">
              <Link href={qs({ limit: limit + STEP })} scroll={false} className="inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition active:scale-95">{lt(undefined, { en: `Show ${Math.min(STEP, ordered.length - shown.length)} more of ${ordered.length - shown.length}`, bn: `আরও ${Math.min(STEP, ordered.length - shown.length)}টি দেখান (বাকি ${ordered.length - shown.length}টির মধ্যে)`, ar: `عرض ${Math.min(STEP, ordered.length - shown.length)} أخرى من ${ordered.length - shown.length}` })}</Link>
            </div>
          )}
        </>
      )}

      {(q.length < 2 || total === 0) && (
        <section className="mt-8">
          {q.length >= 2 && total === 0 && intents.length === 0 && <p className="card-soft rounded-3xl p-6 text-sm">{lt(undefined, { en: `No verses matched “${q}”. Try a shorter or different word, or browse the suggestions below.`, bn: `“${q}” এর সঙ্গে মিলে এমন কোনো আয়াত পাওয়া যায়নি। ছোট বা অন্য শব্দ দিয়ে চেষ্টা করুন, বা নিচের পরামর্শ দেখুন।`, ar: `لم نجد آيات تطابق «${q}». جرّب كلمة أقصر أو مختلفة، أو تصفّح الاقتراحات أدناه.` })}</p>}
          <h2 className="font-display mb-3 mt-6 text-xl font-semibold">{lt(undefined, { en: 'Try searching for', bn: 'এগুলো খুঁজে দেখুন', ar: 'جرّب البحث عن' })}</h2>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="lift rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-accent">{s}</Link>)}
          </div>
          <h2 className="font-display mb-3 mt-8 text-xl font-semibold">{lt(undefined, { en: 'Or explore by topic', bn: 'অথবা বিষয় অনুযায়ী দেখুন', ar: 'أو تصفّح حسب الموضوع' })}</h2>
          <div className="flex flex-wrap gap-2">
            {topics.slice(0, 14).map((t) => <Link key={t.slug} href={`/topics/${t.slug}`} className="lift rounded-full border border-border bg-card px-4 py-2 text-sm hover:bg-accent"><span className="capitalize"><T en={t.en} bn={t.bn} ar={t.ar} /></span></Link>)}
            <Link href="/topics" className="rounded-full px-4 py-2 text-sm font-semibold text-primary hover:underline">{lt(undefined, { en: 'All topics', bn: 'সব বিষয়', ar: 'كل المواضيع' })} <span aria-hidden className="inline-block rtl:rotate-180">→</span></Link>
          </div>
        </section>
      )}
    </div>
  )
}
