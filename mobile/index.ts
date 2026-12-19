// Order matters: the web app's zustand stores (shared from ../lib) persist through
// `localStorage`, so the SQLite-backed polyfill must exist before any of them load.
import 'expo-sqlite/localStorage/install'
import 'expo-router/entry'
