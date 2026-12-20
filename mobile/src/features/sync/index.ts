/**
 * Account + sync for the app. The sync logic is the website's (lib/sync/engine.ts); this file plugs in the app's
 * platform layer (absolute URL + Bearer token, AppState lifecycle, expo-network) and the PKCE sign-in
 * (server side: lib/app-auth.ts, app/(auth)/auth/app, app/api/app/*).
 */
import { AppState, Platform } from 'react-native'
import * as WebBrowser from 'expo-web-browser'
import * as Linking from 'expo-linking'
import * as Network from 'expo-network'
import * as Device from 'expo-device'
import * as engine from '@shared/lib/sync/engine'
import { useSyncState, type AccountUser } from '@shared/lib/sync/state'
import { API_URL } from './config'
import { challengeFor, randomString } from './pkce'
import { clearSession, getSavedUser, getToken, saveSession } from './token'

const POLL_MS = 5 * 60_000
let offline = false
let configured = false

function configure() {
  if (configured) return
  configured = true
  engine.configureSync({
    request: async (method, body) => {
      const token = await getToken()
      const res = await fetch(`${API_URL}/api/sync`, {
        method,
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body,
      })
      // revoked or expired: the engine shows "signed out". Only clear the token this request used — a late 401 from
      // an old token must not sign out a session the user just started.
      if (res.status === 401 && token && (await getToken()) === token) await clearSession()
      return res
    },
    lifecycle: (h) => {
      let poll: ReturnType<typeof setInterval> | undefined
      const startPoll = () => {
        clearInterval(poll)
        poll = setInterval(h.poll, POLL_MS)
      }
      const app = AppState.addEventListener('change', (s) => {
        if (s === 'active') {
          h.focus()
          startPoll()
        } else if (s === 'background') {
          clearInterval(poll)
          h.hide()
        }
      })
      const net = Network.addNetworkStateListener((st) => {
        const nowOffline = st.isConnected === false
        if (nowOffline === offline) return
        offline = nowOffline
        if (offline) h.offline()
        else h.online()
      })
      startPoll()
      return () => {
        clearInterval(poll)
        app.remove()
        net.remove()
      }
    },
    isOffline: () => offline,
    deviceName: () => `${Device.modelName ?? (Platform.OS === 'ios' ? 'iPhone' : 'Android')} · Noor Quran app`,
  })
}

async function fetchMe(token: string, timeoutMs = 8000): Promise<AccountUser | 'unauthorized' | null> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${API_URL}/api/app/me`, { headers: { Authorization: `Bearer ${token}` }, signal: ctrl.signal })
    if (res.status === 401) return 'unauthorized'
    if (!res.ok) return null
    return ((await res.json()) as { user: AccountUser }).user
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

/** Call once at startup: watches local edits, restores a saved session (works offline with the cached user). */
export async function initSync() {
  configure()
  useSyncState.getState().patch({ enabled: true, google: true })
  engine.track()
  const token = await getToken()
  if (!token) {
    useSyncState.getState().patch({ status: 'signed-out' })
    return
  }
  const saved = await getSavedUser()
  if (saved) engine.start(saved) // optimistic: start immediately, the server re-checks the token on every request
  const me = await fetchMe(token)
  if (me === 'unauthorized') {
    await clearSession()
    engine.stop()
  } else if (me && (!saved || me.id !== saved.id || me.email !== saved.email || me.name !== saved.name)) {
    await saveSession(token, me)
    engine.start(me)
  }
}

export type SignInResult = 'ok' | 'cancelled' | 'error'

/** Opens the website's sign-in in an auth browser session and exchanges the returned code for an app token. */
export async function signIn(): Promise<SignInResult> {
  configure()
  const verifier = randomString(48)
  const state = randomString(16)
  const challenge = await challengeFor(verifier)
  const redirectUri = Linking.createURL('auth')
  const url = `${API_URL}/auth/app?${new URLSearchParams({ redirect_uri: redirectUri, state, code_challenge: challenge, code_challenge_method: 'S256' })}`
  const res = await WebBrowser.openAuthSessionAsync(url, redirectUri)
  if (res.type !== 'success') return 'cancelled'
  const back = Linking.parse(res.url)
  const code = typeof back.queryParams?.code === 'string' ? back.queryParams.code : null
  if (!code || back.queryParams?.state !== state) return 'error'
  try {
    const r = await fetch(`${API_URL}/api/app/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: verifier, redirect_uri: redirectUri }),
    })
    if (!r.ok) return 'error'
    const j = (await r.json()) as { token: string; user: AccountUser }
    await saveSession(j.token, j.user)
    engine.start(j.user)
    return 'ok'
  } catch {
    return 'error'
  }
}

/** Sign out on this device only; local data stays. */
export async function signOut() {
  engine.stop()
  await clearSession()
}

/**
 * Permanently delete the account and all synced data on the server (DELETE /api/app/me, App Store 5.1.1(v)), then
 * sign out here. Data on this phone stays. An already-invalid token (401) means the account can't be proven ours
 * any more, so it is reported as an error rather than silently "deleted".
 */
export async function deleteAccount(): Promise<'ok' | 'error'> {
  const token = await getToken()
  if (!token) return 'error'
  const user = useSyncState.getState().user
  // stop syncing first so an in-flight upload can't recreate cloud data for the account being deleted
  engine.stop()
  const restore = () => {
    if (user) engine.start(user)
  }
  try {
    const res = await fetch(`${API_URL}/api/app/me`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    // 401 = the token no longer maps to a user (e.g. an earlier delete succeeded but its response was lost)
    if (res.status !== 204 && res.status !== 200 && res.status !== 401) {
      restore()
      return 'error'
    }
  } catch {
    restore()
    return 'error'
  }
  await clearSession()
  return 'ok'
}

export const syncNow = () => engine.sync('manual')
export const deleteCloudData = () => engine.deleteCloud()
export const resumeSync = () => engine.resume()
export { useSyncState }
