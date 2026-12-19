import { useLocalSearchParams } from 'expo-router'
import { NameSheet } from '@/screens/names/sheet'

export default function Page() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  return <NameSheet slug={String(slug)} />
}
