import { useLocalSearchParams } from 'expo-router'
import { BookScreen } from '@/screens/hadith/book'

export default function Page() {
  const { collection, n } = useLocalSearchParams<{ collection: string; n: string }>()
  return <BookScreen slug={String(collection)} book={Number(n)} />
}
