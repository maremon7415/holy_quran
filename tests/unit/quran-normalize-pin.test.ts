import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { getVerses } from '@/lib/quran/data'
import { normalizeArabic } from '@/lib/quran/normalize'

/**
 * The mobile SQLite FTS index is built with normalizeArabic (mobile/scripts/build-quran-db.mjs).
 * If this hash changes, the bundled DB no longer matches the query folding: bump DB_VERSION in
 * mobile/src/data/search-normalize.ts, rebuild the DB, then update the hash.
 */
describe('normalizeArabic corpus pin', () => {
  it('output over every verse is unchanged', async () => {
    const h = createHash('sha256')
    for (let s = 1; s <= 114; s++) for (const v of await getVerses(s)) h.update(normalizeArabic(v.sim) + '\n')
    expect(h.digest('hex')).toBe('f5fcd92f70094ebed824a3b30bbf4e88b50fedf1499516c12be00e32b3bdb7b6')
  })
})
