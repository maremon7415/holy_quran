import { useLocalSearchParams } from 'expo-router'
import { TajweedRule } from '@/screens/learn/tajweed-rule'

export default function Page() {
  const { rule } = useLocalSearchParams<{ rule: string }>()
  return <TajweedRule slug={String(rule)} />
}
