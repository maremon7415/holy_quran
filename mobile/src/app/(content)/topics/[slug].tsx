import { useLocalSearchParams } from 'expo-router'
import { TopicDetail } from '@/screens/topics/detail'

export default function Page() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  return <TopicDetail slug={String(slug)} />
}
