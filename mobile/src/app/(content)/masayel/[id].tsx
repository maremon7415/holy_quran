import { useLocalSearchParams } from 'expo-router'
import { MasalaDetail } from '@/screens/masayel/detail'

export default function Page() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <MasalaDetail id={String(id)} />
}
