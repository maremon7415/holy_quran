import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query'
import { AppState, Platform } from 'react-native'
import * as Network from 'expo-network'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 5 * 60_000, gcTime: 24 * 60 * 60_000, refetchOnWindowFocus: true },
  },
})

// React Query's "window focus" and "online" are browser concepts — map them to the app
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'))
  onlineManager.setEventListener((setOnline) => {
    const sub = Network.addNetworkStateListener((st) => setOnline(!!st.isConnected))
    return () => sub.remove()
  })
}
