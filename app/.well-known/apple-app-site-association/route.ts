// iOS Universal Links: tells iOS which noorquran.io paths open the app. Served as JSON without a file extension.
// Set APPLE_TEAM_ID (Apple Developer → Membership) in the production environment.
// read the env at request time so a build without the vars can't ship a placeholder forever
export const dynamic = 'force-dynamic'

/** web paths the app has a screen for (keep in sync with mobile/app.json android intentFilters and mobile/src/features/native/web-links.ts) */
const APP_PATHS = ['surah', 'juz', 'dua', 'names-of-allah', 'hadith', 'topics', 'learn', 'zakat-calculator', 'prayer-times', 'qibla', 'dhikr', 'hifz', 'listen', 'ask', 'quran', 'journey', 'guide', 'mushaf']

export function GET() {
  const team = process.env.APPLE_TEAM_ID || 'TEAMID_PLACEHOLDER'
  const components = APP_PATHS.flatMap((p) => [{ '/': `/${p}` }, { '/': `/${p}/*` }, { '/': `/bn/${p}` }, { '/': `/bn/${p}/*` }])
  const body = {
    applinks: {
      details: [{ appIDs: [`${team}.io.noorquran.app`], components }],
    },
  }
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
  })
}
