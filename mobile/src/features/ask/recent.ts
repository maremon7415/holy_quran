import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Recent {
  items: string[]
  add: (q: string) => void
  remove: (q: string) => void
  clear: () => void
}
/** Last questions (device-local; never sent anywhere except the question itself to the API). */
export const useRecentQuestions = create<Recent>()(
  persist(
    (set, get) => ({
      items: [],
      add: (q) => set({ items: [q, ...get().items.filter((x) => x !== q)].slice(0, 8) }),
      remove: (q) => set({ items: get().items.filter((x) => x !== q) }),
      clear: () => set({ items: [] }),
    }),
    { name: 'noor-ask-recent', version: 1 },
  ),
)
