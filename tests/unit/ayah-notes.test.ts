import { describe, it, expect } from 'vitest'
import {
  MAX_NOTE_LENGTH, cleanNotes, filterNotes, listNotes, mergeNotes, migrateNotesState, normalizeNoteText, notesToMarkdown, notesToText, writeNote, withLegacyNotes,
} from '@/lib/notes'
import { mergeQuranStore, resolveStore, hashData } from '@/lib/sync/merge'

const T1 = '2026-01-01T00:00:00.000Z'
const T2 = '2026-01-02T00:00:00.000Z'
const T3 = '2026-01-03T00:00:00.000Z'

describe('note text', () => {
  it('trims and caps to the max length without splitting emoji', () => {
    expect(normalizeNoteText('  hi  ')).toBe('hi')
    expect(Array.from(normalizeNoteText('😀'.repeat(MAX_NOTE_LENGTH + 50)))).toHaveLength(MAX_NOTE_LENGTH)
    expect(normalizeNoteText(42)).toBe('')
  })
})

describe('writeNote / listNotes', () => {
  it('creates, updates and tombstones (a note needs no bookmark)', () => {
    let n = writeNote({}, '2:255', 'throne verse', T1)
    expect(listNotes({ ayahNotes: n }).map((x) => x.key)).toEqual(['2:255'])
    n = writeNote(n, '2:255', 'edited', T2)
    expect(n['2:255']).toEqual({ text: 'edited', updatedAt: T2 })
    n = writeNote(n, '2:255', '   ', T3)
    expect(n['2:255']).toEqual({ text: '', updatedAt: T3, deleted: true })
    expect(listNotes({ ayahNotes: n })).toEqual([])
  })
  it('drops tombstones older than the TTL on write', () => {
    const old = { '1:1': { text: '', updatedAt: T1, deleted: true as const } }
    expect(writeNote(old, '1:2', 'x', '2026-12-01T00:00:00.000Z')['1:1']).toBeUndefined()
  })
  it('sorts newest first and filters by text or reference', () => {
    const l = listNotes({ ayahNotes: { '1:1': { text: 'Mercy', updatedAt: T1 }, '2:2': { text: 'Guidance', updatedAt: T2 } } })
    expect(l.map((x) => x.key)).toEqual(['2:2', '1:1'])
    expect(filterNotes(l, 'merc').map((x) => x.key)).toEqual(['1:1'])
    expect(filterNotes(l, '2:2').map((x) => x.key)).toEqual(['2:2'])
    expect(filterNotes(l, '')).toHaveLength(2)
  })
})

describe('legacy bookmark notes + migration', () => {
  const v0 = { importantAyahs: [{ surahNumber: 2, ayahNumber: 255, tags: [], note: ' old note ', createdAt: T1 }, { surahNumber: 1, ayahNumber: 1, tags: [], createdAt: T1 }], language: 'en' }
  it('migrates v0 state: bookmark notes become notes stamped with createdAt, other fields untouched', () => {
    const m = migrateNotesState(v0)
    expect(m.ayahNotes).toEqual({ '2:255': { text: 'old note', updatedAt: T1 } })
    expect(m.language).toBe('en')
    expect(m.importantAyahs).toEqual(v0.importantAyahs)
  })
  it('a note entry or tombstone beats the legacy bookmark note', () => {
    expect(withLegacyNotes({ ...v0, ayahNotes: { '2:255': { text: '', updatedAt: T2, deleted: true } } })['2:255'].deleted).toBe(true)
    expect(listNotes({ ...v0, ayahNotes: { '2:255': { text: 'new', updatedAt: T2 } } })[0].text).toBe('new')
  })
  it('is idempotent', () => {
    const once = migrateNotesState(v0)
    expect(migrateNotesState(once)).toEqual(once)
  })
  it('survives garbage', () => {
    expect(migrateNotesState({ ayahNotes: 'x', importantAyahs: [null, 3, { note: 5 }] }).ayahNotes).toEqual({})
  })
})

describe('mergeNotes (last-write-wins per note)', () => {
  it('newer edit wins either way round; independent notes union', () => {
    const a = { '1:1': { text: 'a', updatedAt: T1 }, '3:3': { text: 'only a', updatedAt: T1 } }
    const b = { '1:1': { text: 'b', updatedAt: T2 } }
    expect(mergeNotes(a, b)['1:1'].text).toBe('b')
    expect(mergeNotes(b, a)['1:1'].text).toBe('b')
    expect(mergeNotes(a, b)['3:3'].text).toBe('only a')
  })
  it('a newer delete is not undone by an older copy; an edit after the delete wins', () => {
    const del = { '1:1': { text: '', updatedAt: T2, deleted: true as const } }
    expect(mergeNotes({ '1:1': { text: 'x', updatedAt: T1 } }, del)['1:1'].deleted).toBe(true)
    expect(mergeNotes({ '1:1': { text: 'again', updatedAt: T3 } }, del)['1:1'].text).toBe('again')
  })
  it('ties are deterministic (delete wins, then larger text)', () => {
    const x = { '1:1': { text: 'a', updatedAt: T1 } }
    const y = { '1:1': { text: 'b', updatedAt: T1 } }
    const d = { '1:1': { text: '', updatedAt: T1, deleted: true as const } }
    expect(mergeNotes(x, y)).toEqual(mergeNotes(y, x))
    expect(mergeNotes(x, d)['1:1'].deleted).toBe(true)
    expect(mergeNotes(d, x)['1:1'].deleted).toBe(true)
  })
  it('drops malformed entries and over-long text from the wire', () => {
    const m = mergeNotes({ 'bad': { text: 'x', updatedAt: T1 }, '1:1': { text: 'x'.repeat(MAX_NOTE_LENGTH + 10), updatedAt: T1 }, '1:2': { text: 'x', updatedAt: 'nope' } }, null)
    expect(Object.keys(m)).toEqual(['1:1'])
    expect(m['1:1'].text).toHaveLength(MAX_NOTE_LENGTH)
  })
})

describe('mergeQuranStore with notes', () => {
  it('merges notes per key and folds legacy bookmark notes from old clients', () => {
    const a = { importantAyahs: [], ayahNotes: { '1:1': { text: 'new', updatedAt: T3 } } }
    const b = { importantAyahs: [{ surahNumber: 1, ayahNumber: 1, tags: [], note: 'legacy', createdAt: T1 }, { surahNumber: 5, ayahNumber: 5, tags: [], note: 'legacy5', createdAt: T1 }] }
    const m = mergeQuranStore(a, b, T3, T1)
    expect(m.ayahNotes['1:1'].text).toBe('new')
    expect(m.ayahNotes['5:5']).toEqual({ text: 'legacy5', updatedAt: T1 })
  })
  it('a delete on one device survives a concurrent merge', () => {
    const a = { ayahNotes: { '1:1': { text: '', updatedAt: T3, deleted: true } } }
    const b = { ayahNotes: { '1:1': { text: 'x', updatedAt: T2 } } }
    expect(listNotes(mergeQuranStore(a, b, T3, T2))).toEqual([])
    expect(listNotes(mergeQuranStore(b, a, T2, T3))).toEqual([])
  })
  it('on a timestamp tie a map entry beats the other side\'s legacy bookmark note', () => {
    const a = { ayahNotes: { '1:1': { text: 'aaa', updatedAt: T1 } } }
    const b = { importantAyahs: [{ surahNumber: 1, ayahNumber: 1, tags: [], note: 'zzz', createdAt: T1 }] }
    expect(mergeQuranStore(a, b, T1, T2).ayahNotes['1:1'].text).toBe('aaa')
    expect(mergeQuranStore(b, a, T2, T1).ayahNotes['1:1'].text).toBe('aaa')
  })
  it('bookmark copies follow the merged note (older clients converge), deletes clear them', () => {
    const a = { importantAyahs: [{ surahNumber: 1, ayahNumber: 1, tags: [], note: 'stale', createdAt: T1 }], ayahNotes: { '1:1': { text: 'fresh', updatedAt: T3 } } }
    const b = { importantAyahs: [{ surahNumber: 2, ayahNumber: 2, tags: [], note: 'gone', createdAt: T1 }], ayahNotes: { '2:2': { text: '', updatedAt: T2, deleted: true } } }
    const m = mergeQuranStore(a, b, T3, T2)
    expect(m.importantAyahs.find((x: any) => x.ayahNumber === 1).note).toBe('fresh')
    expect('note' in m.importantAyahs.find((x: any) => x.ayahNumber === 2)).toBe(false)
  })
  it('an empty notes map on either side does not leak into the merge', () => {
    const m = mergeQuranStore({ language: 'en', ayahNotes: {} }, { language: 'bn' }, T2, T1)
    expect('ayahNotes' in m).toBe(false)
  })
  it('stores without notes do not gain an ayahNotes key (payload hash unchanged)', () => {
    const m = mergeQuranStore({ language: 'en' }, { language: 'bn' }, T1, T2)
    expect('ayahNotes' in m).toBe(false)
  })
  it('resolveStore three-way merge carries notes both ways', () => {
    const local = { data: { ayahNotes: { '1:1': { text: 'mine', updatedAt: T2 } } }, updatedAt: T2 }
    const remote = { updatedAt: T1, data: { ayahNotes: { '2:2': { text: 'theirs', updatedAt: T1 } } } }
    const r = resolveStore('quran-store', local, remote, hashData({ other: 1 }), T3)!
    expect(r.from).toBe('merged')
    expect(Object.keys((r.data as any).ayahNotes).sort()).toEqual(['1:1', '2:2'])
    expect(r.push && r.apply).toBe(true)
  })
})

describe('tombstone pruning in cleanNotes / mergeNotes', () => {
  const OLD = '2026-01-01T00:00:00.000Z'
  const LATE = '2026-06-01T00:00:00.000Z' // > 90 days later
  it('drops tombstones far older than the newest entry, identically on both sides', () => {
    const a = { '1:1': { text: '', updatedAt: OLD, deleted: true as const }, '1:2': { text: 'x', updatedAt: OLD } }
    const b = { '2:2': { text: 'y', updatedAt: LATE } }
    expect(mergeNotes(a, b)).toEqual(mergeNotes(b, a))
    expect(mergeNotes(a, b)['1:1']).toBeUndefined()
    expect(mergeNotes(a, b)['1:2'].text).toBe('x') // live notes are never pruned
    expect(cleanNotes({ ...a, ...b })['1:1']).toBeUndefined()
  })
  it('never prunes the newest entry, so a map does not empty out; nowMs moves the reference', () => {
    const only = { '1:1': { text: '', updatedAt: OLD, deleted: true as const } }
    expect(cleanNotes(only)['1:1']).toBeTruthy()
    expect(cleanNotes(only, Date.parse(LATE))['1:1']).toBeUndefined()
  })
})

describe('export', () => {
  const notes = listNotes({ ayahNotes: { '2:255': { text: 'line1\nline2', updatedAt: T1 }, '1:1': { text: 'Opening', updatedAt: T2 } } })
  const o = { surahName: (n: number) => (n === 1 ? 'Al-Fatihah' : 'Al-Baqarah'), title: 'Notes', date: '2026-01-05' }
  it('markdown is in Quran order with quoted multi-line text', () => {
    const md = notesToMarkdown(notes, o)
    expect(md.startsWith('# Notes\n')).toBe(true)
    expect(md.indexOf('Al-Fatihah 1:1')).toBeLessThan(md.indexOf('Al-Baqarah 2:255'))
    expect(md).toContain('> line1\n> line2')
  })
  it('plain text export', () => {
    expect(notesToText(notes, o)).toContain('Al-Fatihah 1:1\nOpening')
  })
})
