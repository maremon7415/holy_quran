import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { accountsEnabled } from '@/lib/auth-env'
import { isAllowedAppRedirect, isValidChallenge } from '@/lib/app-auth'
import { T } from '@/lib/i18n/text'

export const metadata: Metadata = { title: 'Sign in to the Noor Quran app', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

type SP = Promise<Record<string, string | string[] | undefined>>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Step 2 of the mobile sign-in (lib/app-auth.ts): sign in on the website, then confirm handing the session to the app. */
export default async function AppAuthPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const redirectUri = one(sp.redirect_uri)
  const state = one(sp.state)
  const challenge = one(sp.code_challenge)
  const method = one(sp.code_challenge_method) ?? 'S256'
  const valid = accountsEnabled() && isAllowedAppRedirect(redirectUri) && isValidChallenge(challenge) && method === 'S256' && !!state && state.length <= 256

  if (!valid) {
    return (
      <div className="card-soft w-full max-w-md p-8 text-center">
        <h1 className="font-display text-2xl">
          <T en="This sign-in link is not valid" bn="এই সাইন-ইন লিংকটি সঠিক নয়" ar="رابط تسجيل الدخول غير صالح" />
        </h1>
        <p className="mt-3 text-muted-foreground">
          <T en="Open the Noor Quran app and tap “Sign in” again." bn="Noor Quran অ্যাপ খুলে আবার “সাইন ইন” চাপুন।" ar="افتح تطبيق نور القرآن واضغط «تسجيل الدخول» مرة أخرى." />
        </p>
      </div>
    )
  }

  const session = await auth()
  if (!session?.user?.id) {
    const self = `/auth/app?${new URLSearchParams({ redirect_uri: redirectUri, state, code_challenge: challenge, code_challenge_method: 'S256' })}`
    redirect(`/login?callbackUrl=${encodeURIComponent(self)}`)
  }

  return (
    <div className="card-soft w-full max-w-md p-8 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.svg" alt="" width={64} height={64} className="mx-auto" />
      <h1 className="mt-4 font-display text-2xl">
        <T en="Continue to the Noor Quran app?" bn="Noor Quran অ্যাপে চালিয়ে যাবেন?" ar="المتابعة إلى تطبيق نور القرآن؟" />
      </h1>
      <p className="mt-3 text-muted-foreground">
        <T en="The app will sign in as" bn="অ্যাপটি সাইন ইন করবে এই অ্যাকাউন্টে:" ar="سيسجّل التطبيق الدخول باسم" />
      </p>
      <p className="mt-1 font-semibold">{session.user.email ?? session.user.name}</p>
      <p className="mt-3 text-sm text-muted-foreground">
        <T
          en="Your bookmarks, reading progress, hifz and settings will sync between the app and noorquran.io."
          bn="আপনার বুকমার্ক, পড়ার অগ্রগতি, হিফজ ও সেটিংস অ্যাপ ও noorquran.io-র মধ্যে সিঙ্ক হবে।"
          ar="ستتم مزامنة إشاراتك المرجعية وتقدّم القراءة والحفظ والإعدادات بين التطبيق والموقع."
        />
      </p>
      <form method="post" action="/api/app/authorize" className="mt-6">
        <input type="hidden" name="redirect_uri" value={redirectUri} />
        <input type="hidden" name="state" value={state} />
        <input type="hidden" name="code_challenge" value={challenge} />
        <button type="submit" className="lift w-full rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          <T en="Continue" bn="চালিয়ে যান" ar="متابعة" />
        </button>
      </form>
      <p className="mt-4 text-xs text-muted-foreground">
        <T en="Didn’t start this from the app? Just close this page." bn="অ্যাপ থেকে শুরু করেননি? পেজটি বন্ধ করে দিন।" ar="لم تبدأ هذا من التطبيق؟ أغلق هذه الصفحة." />
      </p>
    </div>
  )
}
