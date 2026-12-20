import { resolveIncomingPath } from '@/features/native/web-links'

/** Universal / app links from noorquran.io open the matching screen; noorquran:// links pass through untouched. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    return resolveIncomingPath(path)
  } catch {
    return '/'
  }
}
