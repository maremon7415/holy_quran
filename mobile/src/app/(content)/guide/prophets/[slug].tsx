import { useLocalSearchParams } from 'expo-router'
import { GuideScreen } from '@/screens/guide/article'

export default function Page() {
  const { slug, at } = useLocalSearchParams<{ slug: string; at?: string }>()
  return <GuideScreen kind="prophet" slug={String(slug)} at={at} />
}
