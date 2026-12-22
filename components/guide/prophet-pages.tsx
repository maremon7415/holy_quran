import Link from '@/components/app-link'
import { notFound } from 'next/navigation'
import { QuranPassage } from '@/components/learn/ui'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { JsonLd } from '@/components/seo/json-ld'
import { prophets, type Prophet } from '@/data/guide'
import { collectionLd } from '@/lib/content/seo'
import { prophetBySlug, prophetNeighbours } from '@/lib/guide'
import { prophetPath, twin } from '@/lib/guide/links'
import { lt } from '@/lib/i18n/lt'
import type { Locale } from '@/lib/i18n/routes'
import { NotAr } from '@/lib/i18n/text'
import { pick } from '@/lib/i18n/t'
import { ArticleFrame, GuideNote, guideCrumb, guideShell, h2 } from './frame'
import { prophetsText, prophetText, type SlugProps } from './meta'
import { Sources } from './sources'

const CRUMB: Record<Locale, string> = { en: 'Prophets', bn: 'নবীগণ' }
/** The greeting said after a prophet's name. */
const salam = (p: Prophet) => (p.slug === 'muhammad' ? 'ﷺ' : 'عليه السلام')

export function ProphetsPage({ locale }: { locale: Locale }) {
  const text = prophetsText[locale]
  return (
    <div className={guideShell}>
      <JsonLd data={collectionLd({ name: text.title, description: text.description, path: twin(locale, prophetPath()), inLanguage: locale === 'bn' ? 'bn' : 'en', items: prophets.map((p) => ({ name: pick(locale, p.name), href: twin(locale, prophetPath(p.slug)) })) })} />
      <Breadcrumbs locale={locale} items={[{ name: guideCrumb[locale], ar: 'الدليل', href: '/guide' }, { name: CRUMB[locale], ar: 'الأنبياء', href: prophetPath() }]} className="mb-6" />
      <h1 className="font-display max-w-[18ch] text-balance text-[38px] font-semibold leading-[1.12] tracking-tight sm:text-6xl sm:leading-[1.06]">{lt(locale, { en: 'The 25 prophets named in the Quran', bn: 'কুরআনে নাম আসা ২৫ জন নবী', ar: 'الأنبياء الخمسة والعشرون في القرآن' })}</h1>
      <p className="mt-4 max-w-[60ch] text-pretty text-lg leading-relaxed text-muted-foreground">
        {lt(locale, {
          en: 'Each story is told only from the Quran and authentic hadith, with the ayahs beside it. We believe in all of them and make no distinction between them. The order is the one commonly given; the Quran states no dates.',
          bn: 'প্রতিটি কাহিনী শুধু কুরআন ও সহীহ হাদিস থেকে, সঙ্গে আয়াত। আমরা সবার ওপর ঈমান রাখি, কারও মধ্যে পার্থক্য করি না। ক্রমটি প্রচলিত; কুরআনে কোনো সন-তারিখ নেই।',
          ar: 'كل قصة من القرآن وصحيح الحديث وحدهما مع آياتها. نؤمن بهم جميعًا ولا نفرّق بين أحد منهم. والترتيب هو المشهور، ولم يذكر القرآن تواريخ.',
        })}
      </p>
      <Sources refs={['q:2:285', 'q:4:163-165', 'q:40:78']} locale={locale} className="mt-3" />
      <ol className="mt-12">
        {prophets.map((p) => (
          <li key={p.slug} className="group/row relative">
            {/* the thread */}
            <span aria-hidden className="absolute start-[calc(6.5rem+0.9rem)] top-0 h-full w-px bg-gold/40 group-first/row:top-1/2 group-first/row:h-1/2 group-last/row:h-1/2 sm:start-[calc(11rem+1.4rem)]" />
            <Link href={twin(locale, prophetPath(p.slug))} data-prophet={p.slug} className="group grid grid-cols-[6.5rem_1.8rem_minmax(0,1fr)] items-center gap-0 py-3.5 sm:grid-cols-[11rem_2.8rem_minmax(0,1fr)]">
              <span lang="ar" dir="rtl" className="font-arabic text-center text-[30px] leading-[1.9] text-arabic transition-colors group-hover:text-gold sm:text-[44px]">{p.name.ar}</span>
              <span aria-hidden className="relative z-10 mx-auto size-3 rotate-45 border border-gold bg-background transition-colors group-hover:bg-gold" />
              <span className="ps-3 sm:ps-5">
                <span className="font-display block text-xl font-semibold leading-snug group-hover:text-primary sm:text-2xl">{lt(locale, p.name)}</span>
                <span className="mt-0.5 block text-[15px] leading-relaxed text-muted-foreground sm:text-base">{lt(locale, p.blurb)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <GuideNote locale={locale} />
    </div>
  )
}

export async function ProphetPage({ locale, params }: SlugProps & { locale: Locale }) {
  const p = prophetBySlug((await params).slug)
  if (!p) notFound()
  const path = prophetPath(p.slug)
  const text = prophetText(locale, p.slug)
  const { prev, next } = prophetNeighbours(p.slug)
  const lessonsTitle = { en: 'What stays with us', bn: 'আমাদের জন্য শিক্ষা', ar: 'ما نتعلّمه' }
  return (
    <ArticleFrame
      locale={locale}
      path={path}
      crumbs={[{ name: guideCrumb[locale], ar: 'الدليل', href: '/guide' }, { name: CRUMB[locale], ar: 'الأنبياء', href: prophetPath() }, { name: pick(locale, p.name), ar: p.name.ar, href: path }]}
      title={text.title}
      description={text.description}
      keywords={p.keywords}
      about={`Prophet ${p.name.en}`}
      toc={[...p.parts.map((x) => ({ id: x.id, label: x.title })), { id: 'lessons', label: lessonsTitle }]}
      hero={
        <header className="border-b border-gold/40 pb-8 sm:flex sm:items-end sm:justify-between sm:gap-10">
          <div className="min-w-0">
            <h1 className="font-display text-[40px] font-semibold leading-[1.12] tracking-tight sm:text-6xl">{lt(locale, p.name)}</h1>
            <p className="mt-1 text-[15px] text-muted-foreground">
              {locale === 'bn' ? (p.slug === 'muhammad' ? 'সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম' : 'আলাইহিস সালাম') : <NotAr>{p.slug === 'muhammad' ? 'peace and blessings of Allah be upon him' : 'peace be upon him'}{p.aka && p.aka !== p.name.en && `; ${p.aka.startsWith('often') ? p.aka : `${p.aka} in the Bible`}`}</NotAr>}
            </p>
            <p className="mt-4 max-w-[52ch] text-pretty text-lg leading-relaxed sm:text-xl">{lt(locale, p.blurb)}</p>
            {p.people && <p className="mt-2 text-[15px] text-muted-foreground">{lt(locale, { en: 'Sent to', bn: 'প্রেরিত হন', ar: 'أُرسل إلى' })}: {lt(locale, p.people)}</p>}
          </div>
          <p lang="ar" dir="rtl" className="font-arabic shrink-0 text-right leading-[1.6] text-gold max-sm:mt-2 max-sm:leading-[1.4] sm:text-center"><span className="text-[56px] sm:text-[104px]">{p.name.ar}</span> <span className="text-xl sm:text-2xl">{salam(p)}</span></p>
        </header>
      }
      after={
        <nav aria-label={locale === 'bn' ? 'আগের ও পরের নবী' : 'Previous and next prophet'} className="mt-12 grid grid-cols-2 gap-4 border-y border-border">
          {[prev, next].map((x, i) => (x ? (
            <Link key={x.slug} href={twin(locale, prophetPath(x.slug))} rel={i ? 'next' : 'prev'} className={`group py-4 ${i ? 'text-end' : ''}`}>
              <span className="block text-sm text-muted-foreground">{lt(locale, i ? { en: 'Next', bn: 'পরের', ar: 'التالي' } : { en: 'Before', bn: 'আগের', ar: 'السابق' })}</span>
              <span className="font-display block text-xl font-semibold group-hover:text-primary">{lt(locale, x.name)}</span>
            </Link>
          ) : <span key={i} />))}
        </nav>
      }
    >
      {p.parts.map((x) => (
        <section key={x.id} id={x.id} aria-labelledby={`${x.id}-h`} className="scroll-mt-24">
          <h2 id={`${x.id}-h`} className={h2}>{lt(locale, x.title)}</h2>
          <p className="mt-3 max-w-[64ch] text-pretty text-lg leading-[1.8]">{lt(locale, x.body)}</p>
          <Sources refs={x.refs} locale={locale} className="mt-2" />
          {x.quran && <div className="mt-5"><QuranPassage refs={x.quran} locale={locale} /></div>}
        </section>
      ))}
      <section id="lessons" aria-labelledby="lessons-h" className="scroll-mt-24">
        <h2 id="lessons-h" className={h2}>{lt(locale, lessonsTitle)}</h2>
        <ul className="mt-3 max-w-[68ch] divide-y divide-border/70">
          {p.lessons.map((x, i) => (
            <li key={i} className="flex gap-3 py-3">
              <span aria-hidden className="mt-[0.7rem] size-1.5 shrink-0 rotate-45 bg-gold" />
              <div><p className="text-[17px] leading-[1.7]">{lt(locale, x.text)}</p><Sources refs={x.refs} basis={x.basis} locale={locale} className="mt-0.5" /></div>
            </li>
          ))}
        </ul>
      </section>
    </ArticleFrame>
  )
}
