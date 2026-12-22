import Link from '@/components/app-link'
import { resolveDua } from '@/lib/guide/duas'
import { lt } from '@/lib/i18n/lt'
import { localeHref, type Locale } from '@/lib/i18n/routes'
import { NotAr } from '@/lib/i18n/text'
import { getUccharon, getVersesByRefs, parseRef } from '@/lib/quran/data'
import { Sources } from './sources'

/** Words to say: Arabic, pronunciation, meaning, source. Quran duas take their text from data/quran. */
export async function DuaBlock({ id, locale }: { id: string; locale: Locale }) {
  const d = resolveDua(id)
  if (!d) return null
  let ar = d.ar, tlBn = d.tlBn, tl = d.tl, meaning = d.meaning
  if (d.quran) {
    const passages = d.passages ?? [d.quran]
    const verses = await getVersesByRefs(passages)
    const surahs = [...new Set(passages.map((r) => parseRef(r)!.surah))]
    const ucc = new Map(await Promise.all(surahs.map(async (n) => [n, await getUccharon(n)] as const)))
    ar ??= verses.map((v) => v.ar).join(' ۝ ')
    tlBn ??= verses.map((v) => ucc.get(v.surah)?.[v.n - 1]).filter(Boolean).join(' ')
    tl ??= verses.map((v) => v.tl).join(' ')
    meaning ??= { en: verses.map((v) => v.en).join(' '), bn: verses.map((v) => v.bn).join(' ') }
  }
  return (
    <figure data-guide-dua={id} className="mt-4 border-s-2 border-gold/60 ps-4 sm:ps-5">
      <figcaption className="text-sm font-semibold text-gold">{lt(locale, d.title)}</figcaption>
      <p lang="ar" dir="rtl" className="font-arabic mt-2 text-right text-[length:clamp(22px,calc(var(--quran-size,28px)*0.9),40px)] leading-[2.1] text-arabic">{ar}</p>
      {/* Bangla readers get the Bangla pronunciation, others the Latin one */}
      {locale === 'bn'
        ? <p className="mt-2 text-[15px] leading-relaxed text-foreground/85" lang={tlBn ? 'bn' : 'en'}>{tlBn ?? tl}</p>
        : tl && <NotAr><p className="mt-2 text-[15px] italic leading-relaxed text-foreground/85" lang="en">{tl}</p></NotAr>}
      {meaning && <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{lt(locale, meaning)}</p>}
      {d.note && <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{lt(locale, d.note)}</p>}
      {d.refs.length > 0
        ? <Sources refs={d.refs} locale={locale} />
        : d.slug && <p className="mt-1.5 text-[13px] text-muted-foreground"><Link prefetch={false} href={localeHref(locale, `/dua/${d.slug}`)} className="underline decoration-border underline-offset-[3px] hover:text-primary">{d.source ?? lt(locale, { en: 'Dua page', bn: 'দোয়ার পাতা', ar: 'صفحة الدعاء' })}</Link></p>}
    </figure>
  )
}
