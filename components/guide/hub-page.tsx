import Link from '@/components/app-link'
import { Breadcrumbs } from '@/components/seo/breadcrumbs'
import { JsonLd } from '@/components/seo/json-ld'
import { UiIcon } from '@/components/ui-icon'
import { guideCategories, guides, prophets, type Guide } from '@/data/guide'
import { collectionLd } from '@/lib/content/seo'
import { guideBySlug, guidesIn, tickables } from '@/lib/guide'
import { guidePath, prophetPath, twin } from '@/lib/guide/links'
import { buildSearchIndex } from '@/lib/guide/search'
import { Labelled } from '@/lib/i18n/labelled'
import { lt } from '@/lib/i18n/lt'
import { localeHref, type Locale } from '@/lib/i18n/routes'
import { bnNum, pick } from '@/lib/i18n/t'
import { readerHref } from '@/lib/quran/chapters'
import { getVersesByRefs } from '@/lib/quran/data'
import { Arch } from './arch'
import { GuideNote, guideCrumb, guideShell, h2 } from './frame'
import { HubSearch } from './hub-search'
import { hubText } from './meta'
import { TodayStrip } from './today'

const START = guideBySlug('new-muslim')!
const FIRST = [
  { n: 1, href: '/guide/new-muslim', label: { en: 'Say the Shahadah', bn: 'শাহাদাহ পড়ুন', ar: 'انطق بالشهادتين' } },
  { n: 2, href: '/guide/ghusl', label: { en: 'Take a bath (ghusl)', bn: 'গোসল করুন', ar: 'اغتسل' } },
  { n: 3, href: '/learn/salah', label: { en: 'Pray your first prayer', bn: 'প্রথম নামাজ পড়ুন', ar: 'صلِّ أول صلاة' } },
]

/** One line in the table of contents. */
function Entry({ g, locale }: { g: Guide; locale: Locale }) {
  const ticks = tickables(g).length
  return (
    <li className="border-t border-border/80 first:border-t-0">
      <Link href={twin(locale, guidePath(g.slug))} data-guide-entry={g.slug} className="group flex items-center gap-4 py-3.5">
        <UiIcon name={g.icon} size={30} />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold leading-snug transition-colors group-hover:text-primary">{lt(locale, g.name)}</span>
          <span className="mt-0.5 block text-[15px] leading-relaxed text-muted-foreground">{lt(locale, g.blurb)}</span>
        </span>
        {ticks > 0 && <span className="shrink-0 text-[13px] font-semibold text-gold max-sm:hidden">{lt(locale, { en: 'With checklist', bn: 'চেকলিস্টসহ', ar: 'مع قائمة' })}</span>}
      </Link>
    </li>
  )
}

/** The chain of prophets: 25 names on one thread. */
function ProphetThread({ locale }: { locale: Locale }) {
  return (
    <div className="mt-2 border-t border-border/80 pt-5">
      <h3 className="text-[17px] font-semibold"><Link href={twin(locale, prophetPath())} className="hover:text-primary">{lt(locale, { en: 'The 25 prophets named in the Quran', bn: 'কুরআনে নাম আসা ২৫ জন নবী', ar: 'الأنبياء الخمسة والعشرون في القرآن' })}</Link></h3>
      <Labelled as="ol" label={{ en: 'Prophets', bn: 'নবীগণ', ar: 'الأنبياء' }} className="mt-4 flex flex-wrap gap-y-5">
        {prophets.map((p) => (
          <li key={p.slug} className="group/p relative w-1/4 min-w-20 pt-5 text-center sm:w-1/5 lg:w-[12.5%]">
            <span aria-hidden className="absolute inset-x-0 top-[5px] h-px bg-gold/40" />
            <span aria-hidden className="absolute left-1/2 top-0 size-[11px] -translate-x-1/2 rotate-45 border border-gold bg-background transition-colors group-hover/p:bg-gold" />
            <Link href={twin(locale, prophetPath(p.slug))} className="block rounded-lg py-1">
              <span lang="ar" dir="rtl" className="font-arabic block text-2xl leading-[1.9] text-arabic">{p.name.ar}</span>
              <span className="block text-sm text-muted-foreground group-hover/p:text-primary">{lt(locale, p.name)}</span>
            </Link>
          </li>
        ))}
      </Labelled>
    </div>
  )
}

export async function GuideHubPage({ locale }: { locale: Locale }) {
  const bn = locale === 'bn'
  const text = hubText[locale]
  const [path] = await getVersesByRefs(['1:6'])
  const href = (p: string) => (p.startsWith('/guide') ? twin(locale, p) : localeHref(locale, p))
  return (
    <div className={guideShell}>
      <JsonLd data={collectionLd({
        name: text.title, description: text.description, path: href('/guide'), inLanguage: bn ? 'bn' : 'en',
        items: [...guides.map((g) => ({ name: pick(locale, g.name), href: href(guidePath(g.slug)) })), { name: bn ? 'কুরআনের নবীগণ' : 'Prophets in the Quran', href: href(prophetPath()) }],
      })} />
      <Breadcrumbs locale={locale} items={[{ name: guideCrumb[locale], ar: 'الدليل', href: '/guide' }]} className="mb-6" />
      <div className="lg:flex lg:items-center lg:justify-between lg:gap-12">
        <div>
      <h1 className="font-display max-w-[17ch] text-balance text-[40px] font-semibold leading-[1.1] tracking-tight sm:text-6xl sm:leading-[1.06]">
        {lt(locale, { en: 'How to live as a Muslim, step by step', bn: 'মুসলিম হিসেবে জীবন, ধাপে ধাপে', ar: 'كيف تعيش مسلمًا، خطوة بخطوة' })}
      </h1>
      <p className="mt-4 max-w-[58ch] text-pretty text-lg leading-relaxed text-muted-foreground">
        {lt(locale, {
          en: 'From the first Shahadah to the last prayer over us. Plain steps, and under each one the ayah or hadith it comes from.',
          bn: 'প্রথম শাহাদাহ থেকে শেষ জানাজা পর্যন্ত। সহজ ধাপ, আর প্রতিটির নিচে তার আয়াত বা হাদিস।',
          ar: 'من الشهادة الأولى إلى صلاة الجنازة. خطوات واضحة، وتحت كل خطوة آيتها أو حديثها.',
        })}
      </p>
        </div>
        <figure className="shrink-0 text-center max-lg:hidden">
          <blockquote lang="ar" dir="rtl" className="quran-text text-[46px] !leading-[1.9] !text-gold xl:text-[52px]">{path.ar}</blockquote>
          <figcaption className="mt-1 text-[15px] text-muted-foreground">
            {lt(locale, { en: '“Guide us to the straight path.”', bn: '“আমাদের সরল পথ দেখান।”', ar: 'دعاء كل ركعة' })}{' '}
            <Link href={localeHref(locale, readerHref(1, 6))} className="underline decoration-border underline-offset-4 hover:text-primary">{bn ? '১:৬' : '1:6'}</Link>
          </figcaption>
        </figure>
      </div>

      <HubSearch index={buildSearchIndex()} locale={locale}>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <section aria-labelledby="start-h" className="relative isolate overflow-hidden rounded-[1.75rem] bg-primary px-6 py-7 text-primary-foreground sm:px-8 sm:py-8">
            <div aria-hidden className="absolute inset-0 -z-10 bg-[url('/patterns/girih.svg')] bg-[length:150px] opacity-[0.07] invert dark:invert-0" />
            <h2 id="start-h" className="font-display text-[28px] font-semibold leading-tight sm:text-3xl">{lt(locale, { en: 'New to Islam?', bn: 'ইসলামে নতুন?', ar: 'جديد في الإسلام؟' })}</h2>
            <p className="mt-1.5 max-w-[46ch] text-[16px] leading-relaxed opacity-90">{lt(locale, { en: 'Welcome. You do not need to know everything first. Begin with these three.', bn: 'স্বাগতম। আগে সব জানতে হবে না। এই তিনটি দিয়ে শুরু করুন।', ar: 'أهلًا بك. لست بحاجة إلى معرفة كل شيء أولًا. ابدأ بهذه الثلاث.' })}</p>
            <ol className="mt-5">
              {FIRST.map((s) => (
                <li key={s.n} className="border-t border-current/20">
                  <Link href={href(s.href)} className="flex min-h-14 items-center gap-4 text-[17px] font-semibold underline-offset-4 hover:underline focus-visible:outline-current">
                    <span aria-hidden className="font-display w-6 text-2xl tabular-nums opacity-80">{bn ? bnNum(s.n) : s.n}</span>
                    {lt(locale, s.label)}
                  </Link>
                </li>
              ))}
            </ol>
            <Link href={href(guidePath(START.slug))} className="mt-5 inline-flex min-h-12 items-center rounded-full bg-primary-foreground px-6 text-[15px] font-semibold text-primary transition-transform active:scale-[0.98]">
              {lt(locale, { en: 'Read the first-steps guide', bn: 'প্রথম ধাপের গাইড পড়ুন', ar: 'اقرأ دليل الخطوات الأولى' })}
            </Link>
          </section>
          <TodayStrip locale={locale} guides={Object.fromEntries(guides.map((g) => [g.slug, { name: g.name, icon: g.icon }]))} />
        </div>

        <Labelled as="nav" label={{ en: 'Chapters', bn: 'অধ্যায়', ar: 'الأبواب' }} className="mt-14">
          <ul className="grid grid-cols-4 gap-x-3 gap-y-6 lg:grid-cols-8 lg:gap-x-5">
            {guideCategories.map((c) => (
              <li key={c.id}>
                <a href={`#${c.id}`} className="group block text-center">
                  <Arch className="mx-auto aspect-[100/124] w-full max-w-24 pt-3 transition-transform duration-300 ease-soft group-hover:-translate-y-1"><UiIcon name={c.icon} size={40} className="max-sm:!size-8" /></Arch>
                  <span className="mt-2 block text-[13px] font-semibold leading-snug sm:text-sm">{lt(locale, c.name)}</span>
                </a>
              </li>
            ))}
          </ul>
        </Labelled>

        <div className="mt-14">
          {guideCategories.map((c) => (
            <section key={c.id} id={c.id} aria-labelledby={`${c.id}-h`} className="scroll-mt-20 border-t border-gold/40 py-9 md:grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-12">
              <header className="mb-4 md:sticky md:top-24 md:mb-0 md:self-start">
                <h2 id={`${c.id}-h`} className={h2}>{lt(locale, c.name)}</h2>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{lt(locale, c.blurb)}</p>
              </header>
              <div>
                <ul>{guidesIn(c.id).map((g) => <Entry key={g.slug} g={g} locale={locale} />)}</ul>
                {c.id === 'stories' && <ProphetThread locale={locale} />}
              </div>
            </section>
          ))}
        </div>
      </HubSearch>
      <GuideNote locale={locale} />
    </div>
  )
}
