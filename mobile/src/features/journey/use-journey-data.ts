import { useMemo } from 'react'
import { useAppStore } from '@shared/lib/store'
import { useHifz, hifzStreak } from '@shared/lib/stores/hifz'
import { useJourney } from '@shared/lib/stores/journey'
import { achievements } from '@shared/lib/hifz/achievements'
import { strength, dateStr } from '@shared/lib/hifz/srs'
import { chapters } from '@shared/lib/quran/chapters'
import { useNow } from '@/hooks/use-now'
import { activityMap, graceStreak, liveStreak, memorisedSurahs, versesToday, weekSummary } from './stats'

const COUNTS = chapters.map((c) => c.versesCount)

/** Everything the Journey tab shows, derived once per store change. */
export function useJourneyData() {
  const stats = useAppStore((s) => s.readingStats)
  const progress = useAppStore((s) => s.readingProgress)
  const bookmarks = useAppStore((s) => s.importantAyahs)
  const goal = useAppStore((s) => s.dailyGoal)
  const cards = useHifz((s) => s.cards)
  const hlog = useHifz((s) => s.log)
  const khatams = useJourney((s) => s.khatams)
  // re-derive when the calendar day rolls over with the app open (today / week / streak are day-relative)
  const day = dateStr(useNow(60_000))

  return useMemo(() => {
    const today = day
    const activity = activityMap(stats.readingHistory, hlog)
    const grace = graceStreak(activity)
    const streak = Math.max(liveStreak(stats.lastReadDate, stats.currentStreak), grace.streak)
    const completed = Object.entries(progress)
      .filter(([, p]) => p?.completed)
      .map(([k]) => +k)
    const hifzKnown = Object.values(cards).filter((c) => strength(c) > 0).length
    const hs = hifzStreak(hlog)
    const khatamsDone = khatams.filter((k) => k.finishedAt).length
    const badges = achievements({
      totalVerses: stats.totalVersesRead,
      longestStreak: stats.longestStreak,
      currentStreak: streak,
      completedSurahs: completed,
      bookmarks: bookmarks.length,
      hifzAyahs: hifzKnown,
      hifzStreak: hs,
      khatams: khatamsDone,
      hifzSurahs: memorisedSurahs(cards, COUNTS),
    })
    return {
      activity,
      today: versesToday(stats.readingHistory, today),
      goal,
      streak,
      graceUsed: grace.recentlyUsed,
      week: weekSummary(activity, goal),
      longest: Math.max(stats.longestStreak, streak),
      totalVerses: stats.totalVersesRead,
      completed,
      bookmarks: bookmarks.length,
      hifzKnown,
      khatamsDone,
      badges,
    }
  }, [stats, progress, bookmarks, goal, cards, hlog, khatams, day])
}
