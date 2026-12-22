import Link from '@/components/app-link'
import { notFound } from 'next/navigation'
import { UiIcon } from '@/components/ui-icon'
import { howToLd } from '@/lib/content/seo'
import { categoryOf, guideBySlug, howToSteps, readingMinutes, relatedGuides, tickables } from '@/lib/guide'
import { guidePath, twin } from '@/lib/guide/links'
import { lt } from '@/lib/i18n/lt'
import type { Locale } from '@/lib/i18n/routes'
import { bnNum, pick } from '@/lib/i18n/t'
import { Arch } from './arch'
import { GuideBlock } from './blocks'
import { ArticleFrame, guideCrumb, h2 } from './frame'
import type { SlugProps } from './meta'
import { GuideProgress } from './ticks'

export async function GuidePage({ locale, params }: SlugProps & { locale: Locale }) {
  const g = guideBySlug((await params).slug)
  if (!g) notFound()
  const path = guidePath(g.slug)
  const cat = categoryOf(g)
  const meta = g.meta[locale]
  const steps = howToSteps(g)
  const ticks = tickables(g).map((x) => ({ id: x.id, label: x.label, href: x.id.includes('.') ? `#tick-${x.id}` : `#step-${x.id}` }))
  const min = readingMinutes(g)
  const next = relatedGuides(g)
  return (
    <ArticleFrame
      locale={locale}
      path={path}
      crumbs={[
        { name: guideCrumb[locale], ar: 'الدليل', href: '/guide' },
        { name: pick(locale, g.name), ar: g.name.ar, href: path },
      ]}
      title={meta.title}
      description={meta.description}
      keywords={g.keywords}
      about={cat.name.en}
      ld={steps.length ? [howToLd({ name: meta.title, description: meta.description, path: twin(locale, path), inLanguage: locale === 'bn' ? 'bn' : 'en', steps: steps.map((s) => ({ name: pick(locale, s.title), text: pick(locale, s.body) })) })] : []}
      toc={g.sections.map((s) => ({ id: s.id, label: s.title }))}
      faqs={g.faqs}
      hero={
        <header>
          <div className="flex items-start gap-6 sm:gap-10">
            <div className="min-w-0 flex-1">
              <Link href={`${twin(locale, '/guide')}#${g.cat}`} className="text-sm font-semibold text-gold underline-offset-4 hover:underline">{lt(locale, cat.name)}</Link>
              <h1 className="font-display mt-1.5 max-w-[22ch] text-balance text-[34px] font-semibold leading-[1.15] tracking-tight sm:text-5xl sm:leading-[1.1]">{lt(locale, g.name)}</h1>
            </div>
            <Arch className="h-28 w-[5.6rem] shrink-0 pt-3 max-sm:hidden sm:h-36 sm:w-28"><UiIcon name={g.icon} size={58} /></Arch>
          </div>
          <p className="mt-5 max-w-[62ch] text-pretty text-lg leading-[1.7] text-foreground/90 sm:text-xl sm:leading-[1.65]">{lt(locale, g.summary)}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            {lt(locale, { en: `About ${min} min to read. A summary with its sources, not a fatwa.`, bn: `পড়তে প্রায় ${bnNum(min)} মিনিট। দলিলসহ সারসংক্ষেপ, ফতোয়া নয়।`, ar: `قراءة ${min} دقائق تقريبًا. ملخّص مع أدلته، وليس فتوى.` })}
          </p>
          {ticks.length > 0 && <GuideProgress slug={g.slug} items={ticks} />}
        </header>
      }
      after={next.length > 0 && (
        <nav aria-labelledby="next-h" className="mt-12">
          <h2 id="next-h" className="font-display text-xl font-semibold">{lt(locale, { en: 'Read next', bn: 'এরপর পড়ুন', ar: 'اقرأ بعد ذلك' })}</h2>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {next.map((n) => (
              <li key={n.slug}>
                <Link href={twin(locale, guidePath(n.slug))} className="group flex items-center gap-4 py-3.5">
                  <UiIcon name={n.icon} size={32} />
                  <span><span className="block text-[17px] font-semibold leading-snug group-hover:text-primary">{lt(locale, n.name)}</span><span className="block text-[15px] leading-relaxed text-muted-foreground">{lt(locale, n.blurb)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    >
      {g.sections.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24">
          <h2 id={`${s.id}-h`} className={h2}>{lt(locale, s.title)}</h2>
          <div className="mt-5 space-y-7">{s.blocks.map((b, i) => <GuideBlock key={i} b={b} slug={g.slug} locale={locale} />)}</div>
        </section>
      ))}
    </ArticleFrame>
  )
}
