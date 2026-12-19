/** The website this app syncs with (EAS profiles set EXPO_PUBLIC_API_URL; dev can point at a local server). */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://noorquran.io').replace(/\/$/, '')
