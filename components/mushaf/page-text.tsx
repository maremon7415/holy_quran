'use client'
import { Fragment, type MouseEvent } from 'react'
import Link from '@/components/app-link'
import { ChevronLeft, ChevronRight, ScrollText } from 'lucide-react'
import { Bismillah, VerseBlock, needsBismillah } from '@/components/reader/verse'
import { VerseEnhancer } from '@/components/reader/verse-enhancer'
import { MUSHAF_PAGES, getMushafPage } from '@/lib/mushaf/layout'
import { surahHref } from '@/lib/quran/chapters'
import { surahNameFor } from '@/lib/i18n/surah-name'
import { num } from '@/lib/i18n/t'
import { useLang, useTx } from '@/lib/lang'
import { usePageVerses } from './page-data'
import { pageContents } from './util'

const plain = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

/** The open page as real text with its translation: what screen readers, search engines and the reader's panels work with. */
export function PageText({ pages, onGo }: { pages: number[]; onGo: (page: number) => void }) {
  const t = useTx()
  const lang = useLang()
  const first = pages[0]
  const last = pages[pages.length - 1]
  const a = usePageVerses(first)
  const b = usePageVerses(last)
  const verses = a && b ? (first === last ? a : [...a, ...b]) : null
  const surah = getMushafPage(first).surahs[0]
  const label = pages.map((p) => num(lang, p)).join('–')
  const link = 'card-soft lift flex items-center gap-3 p-4 text-sm font-semibold'
  const nav = (p: number) => ({ href: `/mushaf/${p}`, prefetch: false, scroll: false, onClick: (e: MouseEvent) => { if (plain(e)) { e.preventDefault(); onGo(p) } } })

  return (
    <section aria-labelledby="mushaf-page-title" className="mx-auto max-w-[820px] px-4 pb-32 pt-10 sm:px-6">
      <h1 id="mushaf-page-title" className="text-balance font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        {t({ en: `Quran page ${label}`, bn: `কুরআনের পৃষ্ঠা ${label}`, ar: `المصحف، صفحة ${label}` })}
        <span className="block text-lg font-medium text-muted-foreground">{pages.map((p) => pageContents(lang, p)).join(' · ')} · {t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {num(lang, getMushafPage(first).juz)}</span>
      </h1>
      <div className={lang === 'bn' ? 'verse-list bn-first mt-6' : 'verse-list mt-6'}>
        {verses ? (
          <Fragment key={pages.join()}>
            {verses.map((v, i) => (
              <Fragment key={v.k}>
                {v.n === 1 && (
                  <h2 className="mt-8 text-center font-display text-xl font-semibold">
                    <Link href={surahHref(v.surah)} prefetch={false} className="hover:text-primary">{t({ en: 'Surah', bn: 'সূরা', ar: 'سورة' })} {surahNameFor(lang, v.surah)}</Link>
                  </h2>
                )}
                {v.n === 1 && needsBismillah(v.surah) && <Bismillah locale={lang === 'bn' ? 'bn' : 'en'} />}
                {i > 0 && v.n > 1 && <div className="ayah-divider" aria-hidden />}
                <VerseBlock verse={{ ...v, sim: '' }} surah={v.surah} scoped full bt={v.bt} locale={lang === 'bn' ? 'bn' : 'en'} />
              </Fragment>
            ))}
            <VerseEnhancer chapters={[...new Set(verses.map((v) => v.surah))]} />
          </Fragment>
        ) : (
          <div className="space-y-4 py-6" aria-busy="true">{[90, 70, 100, 60, 85].map((w, i) => <div key={i} className="shimmer h-5 rounded-full bg-muted" style={{ width: `${w}%` }} />)}</div>
        )}
      </div>
      <nav aria-label={t({ en: 'Mushaf pages', bn: 'মুসহাফের পৃষ্ঠা', ar: 'صفحات المصحف' })} className="mt-10 grid grid-cols-2 gap-3">
        {first > 1 ? <Link rel="prev" {...nav(first - 1)} className={link}><ChevronLeft className="size-5 text-primary rtl:rotate-180" />{t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'صفحة' })} {num(lang, first - 1)}</Link> : <span />}
        {last < MUSHAF_PAGES ? <Link rel="next" {...nav(last + 1)} className={`${link} justify-end`}>{t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'صفحة' })} {num(lang, last + 1)}<ChevronRight className="size-5 text-primary rtl:rotate-180" /></Link> : <span />}
        <Link href={surahHref(surah)} prefetch={false} className={`${link} col-span-2 justify-center`}><ScrollText className="size-5 text-primary" />{t({ en: `Read Surah ${surahNameFor(lang, surah)} ayah by ayah`, bn: `সূরা ${surahNameFor(lang, surah)} আয়াত ধরে পড়ুন`, ar: `اقرأ سورة ${surahNameFor(lang, surah)} آية آية` })}</Link>
      </nav>
    </section>
  )
}
