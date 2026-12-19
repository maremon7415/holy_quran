import { useLocalSearchParams } from 'expo-router'
import { LetterSheet } from '@/screens/learn/letter-sheet'

export default function Page() {
  const { letter } = useLocalSearchParams<{ letter: string }>()
  return <LetterSheet id={String(letter)} />
}
