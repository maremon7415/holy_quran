'use client'
import { useMemo, useState } from 'react'
import { Panel } from '@/components/reader/panel'
import { Segmented } from '@/components/reader/controls'
import { chapters, surahNamesBn } from '@/lib/quran/chapters'
import { juzNameAr } from '@/lib/mushaf/fonts'
import { clampPage, MUSHAF_PAGES, pageOfJuz, pageOfSurah } from '@/lib/mushaf/layout'
import { surahNameFor } from '@/lib/i18n/surah-name'
import { num } from '@/lib/i18n/t'
import { useLang, useTx } from '@/lib/lang'
import { cn } from '@/lib/utils'

type Tab = 'surah' | 'juz' | 'page'

export function JumpPanel({ open, onOpenChange, page, onGo }: { open: boolean; onOpenChange: (o: boolean) => void; page: number; onGo: (page: number) => void }) {
  const t = useTx()
  const lang = useLang()
  const [tab, setTab] = useState<Tab>('surah')
  const [q, setQ] = useState('')
  const [n, setN] = useState('')
  const go = (p: number) => { onOpenChange(false); onGo(p) }
  const list = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
    if (!s) return chapters
    return chapters.filter((c) => String(c.id) === s || [c.nameSimple, c.nameArabic, c.meaning, surahNamesBn[c.id - 1]].some((x) => x?.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').includes(s)))
  }, [q])
  const currentSurah = chapters.findLast((c) => pageOfSurah(c.id) <= page)?.id
  const row = 'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition hover:bg-muted active:scale-[0.99]'

  return (
    <Panel open={open} onOpenChange={onOpenChange} title={t({ en: 'Go to', bn: 'যান', ar: 'انتقل إلى' })}>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'surah', label: t({ en: 'Surah', bn: 'সূরা', ar: 'السورة' }) },
          { value: 'juz', label: t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' }) },
          { value: 'page', label: t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'الصفحة' }) },
        ]}
      />
      {tab === 'surah' && (
        <>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t({ en: 'Surah name or number', bn: 'সূরার নাম বা নম্বর', ar: 'اسم السورة أو رقمها' })}
            aria-label={t({ en: 'Find a surah', bn: 'সূরা খুঁজুন', ar: 'ابحث عن سورة' })}
            className="my-3 h-11 w-full rounded-2xl border bg-card px-4 text-base outline-none sm:text-sm"
          />
          <ul>
            {list.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => go(pageOfSurah(c.id))} aria-current={c.id === currentSurah || undefined} className={cn(row, c.id === currentSurah && 'bg-accent')}>
                  <span className="w-8 shrink-0 text-center text-sm font-bold tabular-nums text-gold">{num(lang, c.id)}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{surahNameFor(lang, c.id)}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">{t({ en: 'p.', bn: 'পৃ.', ar: 'ص' })} {num(lang, pageOfSurah(c.id))}</span>
                  <span lang="ar" className="w-20 shrink-0 text-end font-arabic text-lg leading-none">{c.nameArabic}</span>
                </button>
              </li>
            ))}
          </ul>
          {!list.length && <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t({ en: 'No surah by that name. Try its number.', bn: 'এই নামে কোনো সূরা নেই। নম্বর দিয়ে চেষ্টা করুন।', ar: 'لا توجد سورة بهذا الاسم. جرّب رقمها.' })}</p>}
        </>
      )}
      {tab === 'juz' && (
        <ul className="mt-3">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
            <li key={j}>
              <button type="button" onClick={() => go(pageOfJuz(j))} className={row}>
                <span className="flex-1 text-[15px] font-semibold">{t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {num(lang, j)}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{t({ en: 'p.', bn: 'পৃ.', ar: 'ص' })} {num(lang, pageOfJuz(j))}</span>
                <span lang="ar" className="w-40 text-end font-arabic text-lg leading-none">{juzNameAr(j)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {tab === 'page' && (
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (n) go(clampPage(+n)) }}>
          <input
            autoFocus
            inputMode="numeric"
            value={n}
            onChange={(e) => setN(e.target.value.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').slice(0, 3))}
            placeholder={`1–${MUSHAF_PAGES}`}
            aria-label={t({ en: 'Page number', bn: 'পৃষ্ঠা নম্বর', ar: 'رقم الصفحة' })}
            className="h-12 min-w-0 flex-1 rounded-2xl border bg-card px-4 text-center text-lg font-semibold tabular-nums outline-none"
          />
          <button type="submit" disabled={!n} className="rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition active:scale-95 disabled:opacity-50">{t({ en: 'Open page', bn: 'পৃষ্ঠা খুলুন', ar: 'افتح الصفحة' })}</button>
        </form>
      )}
    </Panel>
  )
}
