import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../..')
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8')

/** Things that made pages slow once and are easy to bring back by accident. */
describe('page weight guards', () => {
  it('every UI icon has the WebP that <UiIcon> shows', () => {
    const dir = path.join(root, 'public/icons/ui')
    const names = (ext: string) => fs.readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort()
    expect(names('.webp')).toEqual(names('.png'))
  })

  it('the client half of the guide search does not import the guides', () => {
    const imports = read('lib/guide/search-query.ts').match(/from '[^']+'/g)!
    expect(imports).not.toContain("from '../../data/guide'")
    expect(read('components/guide/hub-search.tsx')).not.toMatch(/guide\/search'/)
  })

  it('links prefetch on hover, not on scroll: pages use the app link', () => {
    const files = (d: string): string[] => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${d}/${e.name}`) : e.name.endsWith('.tsx') ? [`${d}/${e.name}`] : []))
    // places / prayer / calendar / worship keep a few plain links to the shell's own pages
    const plain = [...files('components'), ...files('app')].filter((f) => /from 'next\/link'/.test(read(f)) && !/components\/(app-link|(places|prayer|calendar|worship)\/|pages\/(city-prayer|hijri-date|ramadan))/.test(f))
    expect(plain).toEqual([])
  })

  it('theme() variables that may be undefined have a fallback, or the whole font-family is dropped', () => {
    expect(read('app/globals.css')).not.toMatch(/font-family:[^;]*var\(--font-quran\)|--font-arabic: var\(--font-quran\)|--font-bn\b/)
  })
})
