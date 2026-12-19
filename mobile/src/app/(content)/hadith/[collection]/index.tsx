import { useLocalSearchParams } from 'expo-router'
import { CollectionScreen } from '@/screens/hadith/collection'

export default function Page() {
  const { collection } = useLocalSearchParams<{ collection: string }>()
  return <CollectionScreen slug={String(collection)} />
}
