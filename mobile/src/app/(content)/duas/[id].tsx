import { useLocalSearchParams } from 'expo-router'
import { DuaDetail } from '@/screens/duas/detail'

export default function Page() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <DuaDetail id={String(id)} />
}
