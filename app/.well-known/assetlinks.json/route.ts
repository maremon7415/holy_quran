// Android App Links: ties noorquran.io to the app's signing certificate.
// ANDROID_SHA256_CERT_FINGERPRINTS = comma-separated SHA-256 fingerprints (Play App Signing key + upload key if testing)
// read the env at request time so a build without the vars can't ship a placeholder forever
export const dynamic = 'force-dynamic'

export function GET() {
  const fingerprints = (process.env.ANDROID_SHA256_CERT_FINGERPRINTS ?? '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
  const body = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: 'io.noorquran.app', sha256_cert_fingerprints: fingerprints },
    },
  ]
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
  })
}
