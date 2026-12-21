/**
 * Content model of the Muslim guide (/guide). Everything is plain JSON-serialisable data: no functions, no React, no imports from web code,
 * so the website and the mobile app render the same guides from the same blocks (one component per `Block['t']`).
 */

/** `ar` is given for UI labels (titles, names); long copy stays in English and Bangla by design, like the rest of the site. */
export interface L { en: string; bn: string; ar?: string }

/**
 * One source. Two forms only:
 *  - `q:2:255` / `q:5:6-7`  a Quran passage (text always comes from data/quran)
 *  - `bukhari:8`            a hadith in the library, by its commonly cited number; every one is registered in data/guide/hadith.ts
 */
export type Ref = string

/**
 * Why an item has no direct source of its own.
 *  - `school`     the position of the jurists (named in the text), derived from the sources rather than stated in one numbered text
 *  - `practical`  advice about organising things, not a ruling
 */
export type Basis = 'school' | 'practical'

export interface Sourced { refs?: Ref[]; basis?: Basis }

export interface Step extends Sourced {
  /** unique inside the guide; also the key of the tick in the stored checklist, so never rename one that has shipped */
  id: string
  title: L
  body: L
  /** guide dua ids (data/guide/duas.ts) said at this step */
  duas?: string[]
  /** Quran passages to show in full at this step */
  quran?: string[]
}
export interface Item extends Sourced { text: L }
export interface View extends Sourced { who: L; view: L }
export interface ToolLink { href: string; icon: string; label: L }

export type Block =
  | ({ t: 'text'; body: L } & Sourced)
  /** ordered procedure; `check` = the reader can tick the steps (saved on the device) */
  | { t: 'steps'; check?: boolean; items: Step[] }
  /** `do` / `dont` lists carry meaning in their style, so renderers must also give them a text label */
  | { t: 'list'; style: 'plain' | 'do' | 'dont'; label?: L; items: Item[] }
  /** things to pack or prepare, tickable */
  | { t: 'checklist'; id: string; items: { id: string; text: L }[] }
  /** first cell of each row is the row header */
  | { t: 'table'; caption: L; head: L[]; rows: ({ cells: L[] } & Sourced)[] }
  | { t: 'quran'; refs: string[] }
  | { t: 'dua'; ids: string[] }
  /** `care` = a warning to read before acting */
  | ({ t: 'note'; tone: 'info' | 'care'; body: L } & Sourced)
  /** where the schools genuinely differ: Hanafi first (the school of most readers), then the others, without ranking them */
  | { t: 'differ'; topic: L; views: View[] }
  | { t: 'links'; items: ToolLink[] }
  | { t: 'timeline'; items: ({ id: string; when: L; title: L; body: L } & Sourced)[] }

export interface Section { id: string; title: L; blocks: Block[] }

export type GuideCategory = 'foundations' | 'purification' | 'prayer' | 'janazah' | 'fasting' | 'hajj' | 'daily' | 'stories'

export interface GuideMeta { title: string; description: string }

export interface Guide {
  slug: string
  cat: GuideCategory
  /** /public/icons/ui/<icon>.png */
  icon: string
  name: L
  /** one line on the hub */
  blurb: L
  /** the answer in short, shown first on the page */
  summary: L
  meta: { en: GuideMeta; bn: GuideMeta }
  /** words people search with, in any language */
  keywords: string[]
  sections: Section[]
  faqs: { q: L; a: L }[]
  /** slugs of guides to read next */
  related: string[]
  /** HowTo structured data uses the steps of this section */
  howTo?: string
}

export interface GuideDua {
  id: string
  title: L
  /** Arabic for hadith duas, copied from the cited hadith; Quran duas use `quran` instead and take their text from data/quran */
  ar?: string
  quran?: string
  /** Bangla pronunciation and Latin transliteration (hadith duas only) */
  tlBn?: string
  tl?: string
  meaning?: L
  refs: Ref[]
  /** existing /dua/{slug} page, when the site already has this dua */
  slug?: string
  note?: L
}

export interface GuideHadith {
  /** `bukhari:8` */
  id: Ref
  /** Arabic phrases (diacritics ignored) the numbered hadith must contain; checked by scripts/check-guide-refs.mjs */
  must: string[]
  /** grading by al-Albani in the corpus, for hadith outside al-Bukhari and Muslim */
  grade?: 'sahih' | 'hasan'
  /** another grader in the corpus calls it weak; the page says so */
  disputed?: true
}

/* ───────── prophets ───────── */
export interface StoryPart { id: string; title: L; body: L; refs: Ref[]; /** a passage worth showing in full */ quran?: string[] }
export interface Prophet {
  slug: string
  /** order used in the list (traditional chronological order; the Quran does not give dates) */
  n: number
  name: L & { ar: string }
  /** the name used in the Bible, for searchers */
  aka?: string
  blurb: L
  /** to whom he was sent, when the Quran says */
  people?: L
  parts: StoryPart[]
  lessons: Item[]
  keywords: string[]
}
