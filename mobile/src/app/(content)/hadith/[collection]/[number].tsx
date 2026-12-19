import { useLocalSearchParams } from 'expo-router'
import { HadithDetail } from '@/screens/hadith/detail'

export default function Page() {
  const { collection, number } = useLocalSearchParams<{ collection: string; number: string }>()
  return <HadithDetail slug={String(collection)} number={Number(number)} />
}
