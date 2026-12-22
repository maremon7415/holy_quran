'use client'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Link from '@/components/app-link'
import { Clock, Search, X } from 'lucide-react'
import { useTx } from '@/lib/lang'
import { chapters, juzHref, readerHref, surahHref } from '@/lib/quran/chapters'
import { MAX_RECENT_SEARCHES, parseSearchIntents, pushRecentSearch, type SearchIntent } from '@/lib/quran/search-core'

const KEY = 'noor-quran-search-recents'
const read = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX_RECENT_SEARCHES) : []
  } catch {
    return []
  }
}
const write = (v: string[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v))
  } catch {
    /* private mode / quota: recents are a convenience only */
  }
}

function intentHref(i: SearchIntent): string {
  if (i.kind === 'verse') return readerHref(i.surah, i.from)
  if (i.kind === 'surah') return surahHref(i.surah)
  if (i.kind === 'juz') return juzHref(i.juz)
  return `/search?q=${encodeURIComponent(`page ${i.page}`)}` // server resolves the exact first ayah
}

/**
 * The /search form (a plain GET form, so it works without JS). With JS it adds, per device:
 * recent searches, and a debounced "Go to" shortcut while typing (2:255, juz 30, surah names).
 */
export function SearchBox({ q, exact = false, lang = 'auto' }: { q: string; exact?: boolean; lang?: string }) {
  const t = useTx()
  const id = useId()
  const [value, setValue] = useState(q)
  const [debounced, setDebounced] = useState(q)
  const [recents, setRecents] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const h = setTimeout(() => setDebounced(value), 180)
    return () => clearTimeout(h)
  }, [value])

  useEffect(() => {
    const list = read()
    if (q.trim().length >= 2) {
      const next = pushRecentSearch(list, q)
      write(next)
      setRecents(next)
    } else setRecents(list)
  }, [q])

  useEffect(() => {
    if (!open) return
    const off = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', off)
    return () => document.removeEventListener('pointerdown', off)
  }, [open])

  const intents = useMemo(() => (debounced.trim() ? parseSearchIntents(debounced).slice(0, 3) : []), [debounced])
  const needle = value.trim().toLowerCase()
  const shownRecents = recents.filter((r) => !needle || r.toLowerCase().includes(needle)).slice(0, MAX_RECENT_SEARCHES)
  const showPanel = open && (intents.length > 0 || shownRecents.length > 0)

  const label = (i: SearchIntent) => {
    if (i.kind === 'verse') return `${chapters[i.surah - 1].nameSimple} ${i.surah}:${i.from}${i.to > i.from ? `–${i.to}` : ''}`
    if (i.kind === 'surah') return `${chapters[i.surah - 1].nameSimple} (${i.surah})`
    if (i.kind === 'juz') return t({ en: `Juz ${i.juz}`, bn: `পারা ${i.juz}`, ar: `الجزء ${i.juz}` })
    return t({ en: `Page ${i.page}`, bn: `পৃষ্ঠা ${i.page}`, ar: `صفحة ${i.page}` })
  }

  return (
    <form action="/search" role="search" className="mt-6 max-w-xl" onSubmit={() => value.trim().length >= 2 && write(pushRecentSearch(read(), value))}>
      <div ref={wrap} className="relative">
        <Search className="pointer-events-none absolute start-4 top-6 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          name="q"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          autoComplete="off"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={`${id}-panel`}
          aria-label={t({ en: 'Search the Quran', bn: 'কুরআনে অনুসন্ধান', ar: 'ابحث في القرآن' })}
          placeholder={t({ en: 'Word, 2:255, juz 30, surah name…', bn: 'শব্দ, ২:২৫৫, পারা ৩০, সূরার নাম…', ar: 'كلمة، ٢:٢٥٥، جزء ٣٠، اسم سورة…' })}
          className="h-12 w-full rounded-full border border-border bg-card ps-11 pe-28 text-[15px] shadow-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
        />
        <button type="submit" className="absolute end-1.5 top-6 -translate-y-1/2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition active:scale-95">{t({ en: 'Search', bn: 'খুঁজুন', ar: 'بحث' })}</button>
        {showPanel && (
          <div id={`${id}-panel`} className="absolute inset-x-0 top-14 z-30 overflow-hidden rounded-3xl border border-border bg-popover p-2 text-popover-foreground shadow-lg">
            {intents.map((i, k) => (
              <Link key={`i${k}`} href={intentHref(i)} className="flex items-center justify-between rounded-2xl px-3 py-2 text-sm hover:bg-accent">
                <span><span className="text-xs text-muted-foreground">{t({ en: 'Go to', bn: 'যান', ar: 'انتقل إلى' })}</span> <span className="font-semibold">{label(i)}</span></span>
                <span aria-hidden className="rtl:rotate-180">→</span>
              </Link>
            ))}
            {shownRecents.length > 0 && (
              <>
                <div className="flex items-center justify-between px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t({ en: 'Recent', bn: 'সাম্প্রতিক', ar: 'الأخيرة' })}
                  <button type="button" onClick={() => { write([]); setRecents([]) }} className="rounded px-1 normal-case hover:text-foreground">{t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })}</button>
                </div>
                {shownRecents.map((r) => (
                  <div key={r} className="flex items-center gap-1">
                    <Link href={`/search?q=${encodeURIComponent(r)}`} className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-3 py-2 text-sm hover:bg-accent">
                      <Clock className="size-3.5 shrink-0 text-muted-foreground" aria-hidden /> <span className="truncate">{r}</span>
                    </Link>
                    <button type="button" aria-label={t({ en: 'Remove', bn: 'সরান', ar: 'إزالة' })} onClick={() => { const n = recents.filter((x) => x !== r); write(n); setRecents(n) }} className="rounded-full p-2 text-muted-foreground hover:bg-accent"><X className="size-3.5" /></button>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input type="checkbox" name="exact" value="1" defaultChecked={exact} className="size-4 accent-[var(--primary)]" />
          <span>{t({ en: 'Exact match', bn: 'হুবহু মিল', ar: 'مطابقة تامة' })}</span>
        </label>
        <label className="inline-flex items-center gap-2">
          <span className="text-muted-foreground">{t({ en: 'Language', bn: 'ভাষা', ar: 'اللغة' })}</span>
          <select name="lang" defaultValue={lang} className="h-8 rounded-full border border-border bg-card px-3 text-sm">
            <option value="auto">{t({ en: 'Auto', bn: 'স্বয়ংক্রিয়', ar: 'تلقائي' })}</option>
            <option value="ar">العربية</option>
            <option value="en">English</option>
            <option value="bn">বাংলা</option>
          </select>
        </label>
      </div>
    </form>
  )
}
