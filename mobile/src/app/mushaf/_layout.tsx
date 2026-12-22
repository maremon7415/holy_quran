import { Stack } from 'expo-router'
export { ErrorFallback as ErrorBoundary } from '@/components/error-fallback'

/** No swipe-back: on the left edge of the screen a pull to the right turns the page of the book. */
export default function Layout() {
  return <Stack screenOptions={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
}
