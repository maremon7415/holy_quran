import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface QuizStore {
  best: number
  played: number
  record: (score: number) => boolean
}

/** Best score of the letter quiz (device-local). */
export const useLetterQuiz = create<QuizStore>()(
  persist(
    (set, get) => ({
      best: 0,
      played: 0,
      record: (score) => {
        const isBest = score > get().best
        set({ best: Math.max(get().best, score), played: get().played + 1 })
        return isBest
      },
    }),
    { name: 'noor-letter-quiz', version: 1 },
  ),
)
