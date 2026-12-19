/**
 * Text normalisation shared by the database build script (Node) and the app's search,
 * so indexed text and typed queries are folded the same way. Pure: no imports.
 */

/** Bump when the bundled database changes (schema or content). The file name carries it. */
export const DB_VERSION = 1

/** Bangla: tolerate the long/short vowel spellings people mix up (ি/ী, ু/ূ), nukta forms and ZW joiners. */
export function normalizeBangla(s: string) {
  return s
    .replace(/[\u200c\u200d]/g, '')
    .replace(/ী/g, 'ি')
    .replace(/ূ/g, 'ু')
    .replace(/ঈ/g, 'ই')
    .replace(/ঊ/g, 'উ')
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়')
    .replace(/য়/g, 'য়')
    .replace(/-/g, '')
    .replace(/[^\u0980-\u09FF\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Latin: lower-case, strip accents (Allāh → allah) and punctuation. */
export function normalizeLatin(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
