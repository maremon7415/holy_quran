import { describe, it, expect, vi, beforeEach } from 'vitest'

describe('quran-store notes', () => {
  let mem: Map<string, string>
  beforeEach(() => {
    vi.resetModules()
    mem = new Map<string, string>()
    // a minimal in-memory localStorage so zustand/persist runs in the node test environment
    const ls = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    }
    vi.stubGlobal('localStorage', ls)
    vi.stubGlobal('window', { localStorage: ls })
  })

  it('setAyahNote writes, edits and tombstones independent of bookmarks', async () => {
    const { useAppStore } = await import('@/lib/store')
    const s = useAppStore.getState()
    expect(useAppStore.getState().ayahNotes).toBeUndefined() // created lazily, never an empty map
    s.setAyahNote(18, 10, '  a prayer  ')
    expect(useAppStore.getState().ayahNotes!['18:10'].text).toBe('a prayer')
    expect(useAppStore.getState().importantAyahs).toHaveLength(0)
    s.setAyahNote(18, 10, '')
    expect(useAppStore.getState().ayahNotes!['18:10'].deleted).toBe(true)
  })

  it('mirrors the note onto an existing bookmark (older clients read it there) and clears it on delete', async () => {
    const { useAppStore } = await import('@/lib/store')
    const s = useAppStore.getState()
    s.addImportantAyah({ surahNumber: 2, ayahNumber: 255, tags: [], note: 'old' })
    s.setAyahNote(2, 255, ' new text ')
    expect(useAppStore.getState().importantAyahs[0].note).toBe('new text')
    s.setAyahNote(2, 255, '')
    expect('note' in useAppStore.getState().importantAyahs[0]).toBe(false)
  })

  it('loads a v0 payload unchanged: bookmark notes are read as notes, not copied into ayahNotes', async () => {
    mem.set('quran-store', JSON.stringify({ state: { importantAyahs: [{ surahNumber: 2, ayahNumber: 286, tags: [], note: 'legacy', createdAt: '2026-01-01T00:00:00.000Z' }] }, version: 0 }))
    const { useAppStore } = await import('@/lib/store')
    const { getNoteText } = await import('@/lib/notes')
    await useAppStore.persist.rehydrate()
    expect(useAppStore.getState().ayahNotes).toBeUndefined()
    expect(getNoteText(useAppStore.getState(), 2, 286)).toBe('legacy')
    expect(useAppStore.persist.getOptions().version).toBe(1)
  })

  it('drops an empty notes map left by an earlier build', async () => {
    mem.set('quran-store', JSON.stringify({ state: { ayahNotes: {}, language: 'bn' }, version: 1 }))
    const { useAppStore } = await import('@/lib/store')
    await useAppStore.persist.rehydrate()
    expect('ayahNotes' in useAppStore.getState()).toBe(false)
    expect(useAppStore.getState().language).toBe('bn')
  })
})
