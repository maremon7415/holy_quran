import type { Metadata, Viewport } from 'next'
import {
  Manrope, Fraunces, Amiri_Quran, Amiri, Scheherazade_New, Noto_Naskh_Arabic, Lateef, Hind_Siliguri,
} from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import Providers from '@/components/providers'
import { SiteHeader } from '@/components/shell/site-header'
import { MobileTabBar } from '@/components/shell/mobile-tabbar'
import { SiteFooter } from '@/components/shell/site-footer'
import { CommandPalette } from '@/components/shell/command-palette'
import { PlayerRoot } from '@/components/player/player-root'
import { ServiceWorkerRegister } from '@/components/shell/sw-register'
import { ReaderIconSprite } from '@/components/reader/icon-sprite'
import { readerPrefsScript } from '@/lib/stores/reader'
import { localeScript } from '@/lib/i18n/script'
import { themeColorScript } from '@/lib/theme-color'
import { HtmlLangSync } from '@/components/shell/html-lang-sync'
import { AttrLocalizer } from '@/components/shell/attr-localizer'
import { site, absoluteUrl } from '@/lib/site'
import { T } from '@/lib/i18n/text'
import { JsonLd } from '@/components/seo/json-ld'
import { organizationLd, ORG_ID, WEBSITE_ID } from '@/lib/seo/structured'
import { verificationMeta } from '@/lib/seo/verification'

const ui = Manrope({ subsets: ['latin'], variable: '--font-ui', display: 'swap' })
const display = Fraunces({ subsets: ['latin'], variable: '--font-display-serif', display: 'swap', axes: ['opsz'] })
const amiriQuran = Amiri_Quran({ weight: '400', subsets: ['arabic'], variable: '--font-amiri-quran', display: 'swap' })
const amiri = Amiri({ weight: ['400', '700'], subsets: ['arabic'], variable: '--font-amiri', display: 'swap', preload: false })
const scheherazade = Scheherazade_New({ weight: ['400', '700'], subsets: ['arabic'], variable: '--font-scheherazade', display: 'swap', preload: false })
const notoNaskh = Noto_Naskh_Arabic({ subsets: ['arabic'], variable: '--font-noto-naskh', display: 'swap', preload: false })
const lateef = Lateef({ weight: ['400'], subsets: ['arabic'], variable: '--font-lateef', display: 'swap', preload: false })
// Bangla: not preloaded (English pages barely use it). `optional`: a first visit on a slow line keeps the phone's own Bangla font instead of
// re-flowing the text when this one arrives; it is cached for the next page.
const hind = Hind_Siliguri({ weight: ['400', '600', '700'], subsets: ['bengali'], variable: '--font-hind-siliguri', display: 'optional', preload: false })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — Read Al Quran Online with Bangla & English Translation | আল কুরআন`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  keywords: [...site.keywords],
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  manifest: '/manifest.json',
  openGraph: {
    type: 'website',
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    url: site.url,
    locale: site.locale,
    alternateLocale: [...site.alternateLocales],
  },
  twitter: { card: 'summary_large_image', title: site.name, description: site.description },
  // index/follow is the default; spelling it out here would contradict the automatic noindex on 404 pages
  robots: { googleBot: { 'max-image-preview': 'large', 'max-snippet': -1 } },
  // 'default', not 'black-translucent': the latter always draws a white clock and battery, unreadable on the light themes
  appleWebApp: { capable: true, statusBarStyle: 'default', title: site.name },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  category: 'religion',
  // search-console ownership tags from env (GOOGLE_SITE_VERIFICATION, BING_SITE_VERIFICATION, YANDEX_VERIFICATION)
  verification: verificationMeta(),
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8f7f3' },
    { media: '(prefers-color-scheme: dark)', color: '#0a110f' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

const websiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: site.name,
  alternateName: ['Noor Quran', 'নূর কুরআন', 'Al Quran Online'],
  url: site.url,
  description: site.description,
  inLanguage: ['en', 'bn', 'ar'],
  publisher: { '@id': ORG_ID },
  sameAs: [site.github],
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/search')}?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const fonts = [ui, display, amiriQuran, amiri, scheherazade, notoNaskh, lateef, hind].map((f) => f.variable).join(' ')
  return (
    <html lang="en" suppressHydrationWarning className={fonts}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: readerPrefsScript }} />
        <script dangerouslySetInnerHTML={{ __html: localeScript }} />
        <script dangerouslySetInnerHTML={{ __html: themeColorScript }} />
        <JsonLd data={[organizationLd(), websiteLd]} />
      </head>
      <body className="min-h-dvh">
        <ReaderIconSprite />
        <Providers>
          <HtmlLangSync />
          <AttrLocalizer />
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"><T en="Skip to content" bn="মূল অংশে যান" ar="انتقل إلى المحتوى" /></a>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="relative outline-none">{children}</main>
          <SiteFooter />
          <MobileTabBar />
          <CommandPalette />
          <PlayerRoot />
          <ServiceWorkerRegister />
        </Providers>
        {process.env.VERCEL === '1' && <Analytics />}{/* only Vercel serves /_vercel/insights */}
      </body>
    </html>
  )
}
