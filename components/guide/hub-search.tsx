'use client'
import Link from '@/components/app-link'
import { Search, X } from 'lucide-react'
import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react'
import { UiIcon } from '@/components/ui-icon'
import { guidePath, prophetPath, twin, type GuideLocale } from '@/lib/guide/links'
import { searchGuides, searchTools, type SearchDoc } from '@/lib/guide/search-query'
import { localeHref } from '@/lib/i18n/routes'
import { num } from '@/lib/i18n/t'
import { useLang, useTx } from '@/lib/lang'

const SUGGEST = {
  en: ['ghusl', 'witr', 'umrah', 'janazah', 'missed prayers', 'aqiqah'],
  bn: ['গোসল', 'বিতর', 'ওমরাহ', 'জানাজা', 'কাজা নামাজ', 'আকিকা'],
  ar: ['الغسل', 'الوتر', 'العمرة', 'الجنازة', 'العقيقة'],
}

/** Search field of the hub. While there is a query its results stand in for the rest of the page (`children`). */
export function HubSearch({ index, locale, children }: { index: SearchDoc[]; locale: GuideLocale; children: ReactNode }) {
  const t = useTx()
  const lang = useLang()
  const [q, setQ] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const query = useDeferredValue(q)
  const hits = useMemo(() => searchGuides(index, query), [index, query])
  const tools = useMemo(() => searchTools(query), [query])
  const found = hits.length + tools.length
  const active = query.trim().length > 0
  const label = t({ en: 'Search the guide', bn: 'গাইডে খুঁজুন', ar: 'ابحث في الدليل' })
  return (
    <>
      <form role="search" onSubmit={(e) => { e.preventDefault(); input.current?.blur() }} className="mt-7 max-w-2xl">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute start-5 top-1/2 size-5 -translate-y-1/2 text-primary" />
          <input
            ref={input}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setQ('') }}
            aria-label={label}
            placeholder={t({ en: 'What do you want to learn?', bn: 'কী করতে শিখতে চান?', ar: 'ماذا تريد أن تتعلّم؟' })}
            className="h-14 w-full rounded-2xl border border-input bg-card pe-14 ps-13 text-[17px] shadow-[0_10px_30px_-18px_rgb(var(--shadow-color)/0.35)] placeholder:text-muted-foreground"
          />
          {q && (
            <button type="button" onClick={() => { setQ(''); input.current?.focus() }} aria-label={t({ en: 'Clear search', bn: 'মুছুন', ar: 'مسح' })} className="absolute end-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-muted-foreground hover:text-foreground">
              <X className="size-5" aria-hidden />
            </button>
          )}
        </div>
        {!active && (
          <p className="mt-3 flex flex-wrap items-center gap-x-4 text-[15px] text-muted-foreground">
            {(SUGGEST[lang] ?? SUGGEST.en).map((s) => (
              <button key={s} type="button" onClick={() => setQ(s)} className="min-h-9 underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary">{s}</button>
            ))}
          </p>
        )}
      </form>
      <p role="status" className="sr-only">{active ? t({ en: `${found} results`, bn: `${num('bn', found)}টি ফলাফল`, ar: `${found} نتائج` }) : ''}</p>
      {active && (
        <section aria-label={t({ en: 'Results', bn: 'ফলাফল', ar: 'النتائج' })} data-guide-results className="mt-6 min-h-[50vh]">
          {found === 0 ? (
            <div className="max-w-xl py-6">
              <p className="font-display text-xl font-semibold">{t({ en: 'Nothing in the guide for that yet.', bn: 'গাইডে এটি এখনো নেই।', ar: 'لا يوجد هذا في الدليل بعد.' })}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                {t({ en: 'Try one simple word, or look in', bn: 'একটি সহজ শব্দ দিয়ে দেখুন, অথবা দেখুন', ar: 'جرّب كلمة واحدة بسيطة، أو ابحث في' })}{' '}
                <Link href="/masayel" className="font-semibold text-primary underline underline-offset-4">{t({ en: 'masayel', bn: 'মাসায়েল', ar: 'المسائل' })}</Link>
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {tools.map((x) => (
                <li key={x.href}>
                  <Link href={localeHref(locale, x.href)} className="group flex items-center gap-4 py-3.5">
                    <UiIcon name={x.icon} size={34} />
                    <span className="min-w-0">
                      <span className="block text-[17px] font-semibold leading-snug group-hover:text-primary">{t(x.label)}</span>
                      <span className="block text-[15px] leading-relaxed text-muted-foreground">{x.href.startsWith('/learn') ? t({ en: 'Full lesson', bn: 'পূর্ণ পাঠ', ar: 'درس كامل' }) : t({ en: 'Tool on this site', bn: 'এই সাইটের টুল', ar: 'أداة في هذا الموقع' })}</span>
                    </span>
                  </Link>
                </li>
              ))}
              {hits.map(({ doc, part }) => {
                const path = twin(locale, doc.kind === 'guide' ? guidePath(doc.slug) : prophetPath(doc.slug))
                return (
                  <li key={doc.kind + doc.slug}>
                    <Link href={part ? `${path}#${part.id}` : path} className="group flex items-center gap-4 py-3.5">
                      <UiIcon name={doc.icon} size={34} />
                      <span className="min-w-0">
                        <span className="block text-[17px] font-semibold leading-snug group-hover:text-primary">{t(doc.name)}</span>
                        <span className="block text-[15px] leading-relaxed text-muted-foreground">{part ? <>→ {t(part.title)}</> : t(doc.blurb)}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
      {/* hidden, not removed: the full contents stay in the document */}
      <div hidden={active}>{children}</div>
    </>
  )
}
