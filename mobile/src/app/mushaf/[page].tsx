import { useLocalSearchParams } from 'expo-router'
import { MushafScreen } from '@/screens/mushaf'

/** /mushaf/50 */
export default function Page() {
  const { page } = useLocalSearchParams<{ page: string }>()
  const n = /^\d{1,3}$/.test(page ?? '') ? Number(page) : undefined
  return <MushafScreen key={n ?? 0} page={n} />
}
