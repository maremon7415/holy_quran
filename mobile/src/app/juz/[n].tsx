import { useLocalSearchParams } from 'expo-router'
import { ReaderScreen } from '@/screens/reader'

/** /juz/3 — the reader over one juz (surah headers inline where a surah begins). */
export default function JuzRoute() {
  const { n } = useLocalSearchParams<{ n: string }>()
  const j = Number(n) || 0
  return <ReaderScreen key={j} juz={j} />
}
