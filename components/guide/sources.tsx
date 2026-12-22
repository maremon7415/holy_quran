import Link from '@/components/app-link'
import { Fragment } from 'react'
import type { Sourced } from '@/data/guide/types'
import { parseGuideRef } from '@/lib/guide/refs'
import { hadithUrl } from '@/lib/hadith/url'
import { lt } from '@/lib/i18n/lt'
import { refLabelL } from '@/lib/i18n/quran'
import { localeHref, type Locale } from '@/lib/i18n/routes'
import { RefLabel } from '@/lib/i18n/surah-name'
import { bnNum } from '@/lib/i18n/t'
import { readerHref } from '@/lib/quran/chapters'

const link = 'underline decoration-border decoration-1 underline-offset-[3px] transition-colors hover:text-primary hover:decoration-primary'

/** Where a statement comes from. Gradings are shown whenever a hadith is not in al-Bukhari or Muslim and is not graded sahih by everyone. */
export function Sources({ refs, basis, locale, className = 'mt-1.5' }: Sourced & { locale: Locale; className?: string }) {
  const parsed = (refs ?? []).flatMap((r) => parseGuideRef(r) ?? [])
  if (!parsed.length && !basis) return null
  return (
    <p data-guide-sources className={`text-[13px] leading-relaxed text-muted-foreground ${className}`}>
      {parsed.map((r, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden> · </span>}
          {r.kind === 'quran' ? (
            <Link prefetch={false} href={localeHref(locale, readerHref(r.surah, r.from))} className={link}>
              {locale === 'bn' ? refLabelL('bn', r.ref) : <RefLabel r={r.ref} />}
            </Link>
          ) : (
            <span>
              <Link prefetch={false} href={hadithUrl(r.collection, r.number, locale)} className={link}>
                {lt(locale, { en: `${r.name.en} ${r.number}`, bn: `${r.name.bn} ${bnNum(r.number)}`, ar: `${r.name.ar} ${r.number}` })}
              </Link>
              {(r.grade === 'hasan' || r.disputed) && (
                <> ({r.disputed
                  ? lt(locale, r.grade === 'hasan' ? { en: 'hasan, chain debated', bn: 'হাসান, সনদে মতভেদ', ar: 'حسن، وفي سنده خلاف' } : { en: 'chain debated', bn: 'সনদে মতভেদ', ar: 'في سنده خلاف' })
                  : lt(locale, { en: 'hasan', bn: 'হাসান', ar: 'حسن' })})</>
              )}
            </span>
          )}
        </Fragment>
      ))}
      {basis && lt(locale, basis === 'school'
        ? { en: 'Position of the scholars', bn: 'ফকীহদের সিদ্ধান্ত', ar: 'قول الفقهاء' }
        : { en: 'Practical advice', bn: 'ব্যবহারিক পরামর্শ', ar: 'نصيحة عملية' })}
    </p>
  )
}
