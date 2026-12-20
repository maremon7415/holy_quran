/** Recent Quran searches, kept on this device only. */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { pushRecentSearch } from '@shared/lib/quran/search-core'

interface SearchHistory {
  recent: string[]
  add: (q: string) => void
  remove: (q: string) => void
  clear: () => void
}

export const useSearchHistory = create<SearchHistory>()(
  persist(
    (set) => ({
      recent: [],
      add: (q) => set((s) => ({ recent: pushRecentSearch(s.recent, q) })),
      remove: (q) => set((s) => ({ recent: s.recent.filter((x) => x !== q) })),
      clear: () => set({ recent: [] }),
    }),
    { name: 'noor-search-history', version: 1 },
  ),
)
