import { Platform } from 'react-native'
import { Stack } from 'expo-router'
import { QiblaScreen } from '@/screens/qibla'

export default function Screen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false, animation: Platform.OS === 'ios' ? 'default' : 'fade_from_bottom', presentation: Platform.OS === 'ios' ? 'fullScreenModal' : undefined, contentStyle: { backgroundColor: '#06120e' } }} />
      <QiblaScreen />
    </>
  )
}
