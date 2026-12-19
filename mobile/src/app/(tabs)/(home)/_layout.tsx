import { Stack } from 'expo-router'
import { useStackOptions } from '@/hooks/use-stack-options'

export default function HomeStack() {
  const o = useStackOptions()
  return (
    <Stack screenOptions={o}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  )
}
