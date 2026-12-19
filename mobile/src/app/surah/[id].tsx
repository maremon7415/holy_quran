import { useLocalSearchParams } from 'expo-router'
import { StateView } from '@/components/ui'

// Placeholder — replaced by the reader in the next step of this PR.
export default function Reader() {
  const { id } = useLocalSearchParams<{ id: string; ayah?: string }>()
  return <StateView icon="quran" title={`Surah ${id}`} />
}
