import 'server-only'
import { authSecret } from '@/lib/auth-env'
import { bearerToken, verifyAppToken } from '@/lib/app-auth'
import { connectDB } from '@/lib/db'
import User from '@/models/User'

export interface AppUser {
  id: string
  name: string | null
  email: string | null
  image: string | null
}

/** The user behind a mobile-app Bearer token, or null (bad/expired/revoked token, or none sent). */
export async function appUserFromRequest(req: Request): Promise<AppUser | null> {
  const token = bearerToken(req)
  const secret = authSecret()
  if (!token || !secret) return null
  const p = verifyAppToken(token, secret)
  if (!p) return null
  await connectDB()
  const u = await User.findById(p.uid).lean<{ _id: { toString(): string }; name?: string; email?: string; image?: string; appTokenVersion?: number }>().catch(() => null)
  if (!u || (u.appTokenVersion ?? 0) !== p.tv) return null
  return { id: u._id.toString(), name: u.name ?? null, email: u.email ?? null, image: u.image ?? null }
}
