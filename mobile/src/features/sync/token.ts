import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import type { AccountUser } from '@shared/lib/sync/state'

const TOKEN = 'noor-app-token'
const USER = 'noor-app-user'

// SecureStore is native-only; the web preview keeps the token in memory
const mem = new Map<string, string>()
const get = (k: string) => (Platform.OS === 'web' ? Promise.resolve(mem.get(k) ?? null) : SecureStore.getItemAsync(k))
const set = (k: string, v: string) => (Platform.OS === 'web' ? (mem.set(k, v), Promise.resolve()) : SecureStore.setItemAsync(k, v))
const del = (k: string) => (Platform.OS === 'web' ? (mem.delete(k), Promise.resolve()) : SecureStore.deleteItemAsync(k))

let cached: string | null | undefined

export async function getToken() {
  if (cached === undefined) cached = await get(TOKEN).catch(() => null)
  return cached
}
export async function saveSession(token: string, user: AccountUser) {
  cached = token
  await set(TOKEN, token)
  await set(USER, JSON.stringify(user))
}
export async function getSavedUser(): Promise<AccountUser | null> {
  try {
    const raw = await get(USER)
    return raw ? (JSON.parse(raw) as AccountUser) : null
  } catch {
    return null
  }
}
export async function clearSession() {
  cached = null
  await del(TOKEN).catch(() => {})
  await del(USER).catch(() => {})
}
