import { useLocalSearchParams } from 'expo-router'
import { StepMode } from '@/screens/guide/step-mode'

export default function Page() {
  const { of, at } = useLocalSearchParams<{ of: string; at?: string }>()
  return <StepMode of={String(of)} at={at} />
}
