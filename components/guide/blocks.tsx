import Link from '@/components/app-link'
import { Check, Scale, TriangleAlert, X } from 'lucide-react'
import { QuranPassage } from '@/components/learn/ui'
import { UiIcon } from '@/components/ui-icon'
import type { Block, Step } from '@/data/guide/types'
import { blockTicks } from '@/lib/guide'
import { lt } from '@/lib/i18n/lt'
import { localeHref, stripLocale, type Locale } from '@/lib/i18n/routes'
import { T } from '@/lib/i18n/text'
import { bnNum } from '@/lib/i18n/t'
import { twin } from '@/lib/guide/links'
import { DuaBlock } from './dua-block'
import { Sources } from './sources'
import { ChecklistItem, StepTick } from './ticks'

const body = 'text-pretty text-[17px] leading-[1.75]'
const kicker = 'mb-1 flex items-center gap-2 text-sm font-semibold'

/** Internal links stay in the page's language; guide pages have a /bn twin of their own. */
export const guideHref = (locale: Locale, href: string) => (stripLocale(href).startsWith('/guide') ? twin(locale, stripLocale(href)) : localeHref(locale, href))

function StepRow({ s, n, slug, check, locale }: { s: Step; n: number; slug: string; check?: boolean; locale: Locale }) {
  return (
    <li id={`step-${s.id}`} data-guide-step={s.id} className="group/step relative scroll-mt-24 pb-8 ps-14 last:pb-0">
      {/* the thread that joins the steps */}
      <span aria-hidden className="absolute bottom-0 start-[19px] top-10 w-0.5 bg-border group-last/step:hidden" />
      <div className="absolute start-0 top-0">
        {check
          ? <StepTick slug={slug} id={s.id} n={n} title={s.title} />
          : <span aria-hidden className="grid size-10 place-items-center rounded-full bg-accent text-sm font-bold tabular-nums text-accent-foreground">{locale === 'bn' ? bnNum(n) : <T en={String(n)} bn={bnNum(n)} />}</span>}
      </div>
      <h3 className="font-display pt-1.5 text-lg font-semibold leading-snug sm:text-xl">{lt(locale, s.title)}</h3>
      <p className={`mt-1.5 ${body}`}>{lt(locale, s.body)}</p>
      <Sources refs={s.refs} basis={s.basis} locale={locale} />
      {s.duas?.map((id) => <DuaBlock key={id} id={id} locale={locale} />)}
      {s.quran && <div className="mt-4"><QuranPassage refs={s.quran} locale={locale} /></div>}
    </li>
  )
}

const LIST = {
  do: { icon: Check, cls: 'text-primary', label: { en: 'Do', bn: 'করণীয়', ar: 'افعل' } },
  dont: { icon: X, cls: 'text-destructive', label: { en: 'Avoid', bn: 'বর্জনীয়', ar: 'تجنّب' } },
}

/** One component per block type; the mobile app mirrors this switch. */
export function GuideBlock({ b, slug, locale }: { b: Block; slug: string; locale: Locale }) {
  switch (b.t) {
    case 'text':
      return <div><p className={`max-w-[68ch] ${body}`}>{lt(locale, b.body)}</p><Sources refs={b.refs} basis={b.basis} locale={locale} /></div>
    case 'steps':
      return <ol className="max-w-[72ch]">{b.items.map((s, i) => <StepRow key={s.id} s={s} n={i + 1} slug={slug} check={b.check} locale={locale} />)}</ol>
    case 'list': {
      const st = b.style === 'plain' ? null : LIST[b.style]
      const label = b.label ?? st?.label
      const Icon = st?.icon
      return (
        <div>
          {label && <p className={`${kicker} ${st?.cls ?? 'text-foreground'}`}>{lt(locale, label)}</p>}
          <ul className="max-w-[72ch] divide-y divide-border/70">
            {b.items.map((x, i) => (
              <li key={i} className="flex gap-3 py-2.5">
                {Icon
                  ? <Icon aria-hidden strokeWidth={2.75} className={`mt-1.5 size-4 shrink-0 ${st!.cls}`} />
                  : <span aria-hidden className="mt-[0.7rem] size-1.5 shrink-0 rotate-45 bg-gold" />}
                <div className="min-w-0"><p className="text-pretty text-[16px] leading-[1.7]">{lt(locale, x.text)}</p><Sources refs={x.refs} basis={x.basis} locale={locale} className="mt-0.5" /></div>
              </li>
            ))}
          </ul>
        </div>
      )
    }
    case 'checklist':
      return (
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {blockTicks(b).map((x) => <li key={x.id} id={`tick-${x.id}`} className="scroll-mt-24 border-b border-border/70"><ChecklistItem slug={slug} id={x.id} text={x.label} /></li>)}
        </ul>
      )
    case 'table':
      return (
        // rows become stacked entries on phones, so nothing scrolls sideways
        <table className="block w-full text-start text-[15px] leading-relaxed sm:table">
          <caption className="mb-2 block text-start text-sm font-semibold sm:table-caption">{lt(locale, b.caption)}</caption>
          <thead className="hidden border-b-2 border-gold/50 text-[13px] text-muted-foreground sm:table-header-group">
            <tr>{b.head.map((h, i) => <th key={i} scope="col" className="py-2 pe-4 text-start font-semibold">{lt(locale, h)}</th>)}</tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {b.rows.map((r, i) => (
              <tr key={i} className="block border-b border-border/70 py-3 sm:table-row sm:py-0">
                {r.cells.map((c, j) => {
                  const Cell = j === 0 ? 'th' : 'td'
                  return (
                    <Cell key={j} {...(j === 0 ? { scope: 'row' } : {})} className={`block text-start align-top sm:table-cell sm:py-3 sm:pe-4 ${j === 0 ? 'pb-1 text-base font-semibold sm:text-[15px]' : 'font-normal max-sm:flex max-sm:gap-3 max-sm:py-0.5'}`}>
                      {j > 0 && <span className="w-28 shrink-0 text-[13px] text-muted-foreground sm:hidden">{lt(locale, b.head[j])}</span>}
                      <span>{lt(locale, c)}</span>
                      {j === 0 && <Sources refs={r.refs} basis={r.basis} locale={locale} className="mt-0.5 font-normal max-sm:hidden" />}
                    </Cell>
                  )
                })}
                {(r.refs || r.basis) && <td className="block sm:hidden"><Sources refs={r.refs} basis={r.basis} locale={locale} /></td>}
              </tr>
            ))}
          </tbody>
        </table>
      )
    case 'quran':
      return <QuranPassage refs={b.refs} locale={locale} />
    case 'dua':
      return <div className="space-y-6">{b.ids.map((id) => <DuaBlock key={id} id={id} locale={locale} />)}</div>
    case 'note':
      return b.tone === 'care' ? (
        <aside data-guide-care className="flex max-w-[72ch] gap-3 rounded-2xl bg-gold-soft px-4 py-3.5">
          <TriangleAlert aria-hidden className="mt-1 size-4.5 shrink-0 text-gold" />
          <div><p className="text-[15px] leading-relaxed">{lt(locale, b.body)}</p><Sources refs={b.refs} basis={b.basis} locale={locale} /></div>
        </aside>
      ) : (
        <aside className="max-w-[72ch] rounded-2xl bg-muted/70 px-4 py-3.5"><p className="text-[15px] leading-relaxed">{lt(locale, b.body)}</p><Sources refs={b.refs} basis={b.basis} locale={locale} /></aside>
      )
    case 'differ':
      return (
        <aside data-guide-differ className="max-w-[72ch] rounded-2xl border border-border bg-card px-4 py-4 sm:px-5">
          <p className={`${kicker} text-gold`}><Scale aria-hidden className="size-4" /> {lt(locale, { en: 'Where the schools differ', bn: 'মাযহাবভেদে মত', ar: 'اختلاف المذاهب' })}</p>
          <p className="font-display text-lg font-semibold leading-snug">{lt(locale, b.topic)}</p>
          <dl className="mt-2 divide-y divide-border/70">
            {b.views.map((v, i) => (
              <div key={i} className="py-2.5 sm:grid sm:grid-cols-[9.5rem_1fr] sm:gap-4">
                <dt className="text-[15px] font-semibold">{lt(locale, v.who)}</dt>
                <dd><p className="text-[15px] leading-relaxed">{lt(locale, v.view)}</p><Sources refs={v.refs} basis={v.basis} locale={locale} className="mt-0.5" /></dd>
              </div>
            ))}
          </dl>
        </aside>
      )
    case 'links':
      return (
        <ul className="flex flex-wrap gap-2.5">
          {b.items.map((x) => (
            <li key={x.href}>
              <Link href={guideHref(locale, x.href)} className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pe-5 ps-3 text-[15px] font-semibold transition-colors hover:border-primary/50 hover:text-primary">
                <UiIcon name={x.icon} size={24} /> {lt(locale, x.label)}
              </Link>
            </li>
          ))}
        </ul>
      )
    case 'timeline':
      return (
        <ol className="max-w-[76ch]">
          {b.items.map((x) => (
            <li key={x.id} id={`ev-${x.id}`} className="group/ev relative scroll-mt-24 pb-9 ps-8 last:pb-0 sm:grid sm:grid-cols-[8.5rem_1fr] sm:gap-10 sm:ps-0">
              <span aria-hidden className="absolute bottom-0 start-[5px] top-3 w-0.5 bg-border group-last/ev:hidden sm:start-[calc(8.5rem+19px)]" />
              <span aria-hidden className="absolute start-0 top-2 size-3 rotate-45 bg-gold sm:start-[calc(8.5rem+14px)]" />
              <p className="text-[15px] font-semibold text-gold sm:pt-0.5 sm:text-end">{lt(locale, x.when)}</p>
              <div>
                <h3 className="font-display text-xl font-semibold leading-snug">{lt(locale, x.title)}</h3>
                <p className={`mt-1 ${body}`}>{lt(locale, x.body)}</p>
                <Sources refs={x.refs} basis={x.basis} locale={locale} />
              </div>
            </li>
          ))}
        </ol>
      )
  }
}
