/** URLs of the guide pages. The Bangla twins exist under /bn whatever BN_ROUTES says, so these do not go through `localeHref`. Pure. */
export type GuideLocale = 'en' | 'bn'

export const guidePath = (slug?: string) => (slug ? `/guide/${slug}` : '/guide')
export const prophetPath = (slug?: string) => (slug ? `/guide/prophets/${slug}` : '/guide/prophets')
export const twin = (locale: GuideLocale, path: string) => (locale === 'bn' ? `/bn${path}` : path)

/** Canonical and hreflang of a page pair. */
export const guideAlternates = (path: string, locale: GuideLocale) => ({
  canonical: twin(locale, path),
  languages: { en: path, bn: twin('bn', path), 'x-default': path } as Record<string, string>,
})
