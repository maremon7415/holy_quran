import { isMushafPage, MUSHAF_PAGES } from '@/lib/mushaf/layout'
import { getPageVerses } from '@/lib/mushaf/server'

/** Text + translations of one mushaf page, for the pages the reader turns to (components/mushaf/page-data.ts). About 3-9 KB each. */
export const dynamic = 'force-static'
export const dynamicParams = false

export const generateStaticParams = () => Array.from({ length: MUSHAF_PAGES }, (_, i) => ({ page: String(i + 1) }))

export async function GET(_req: Request, { params }: { params: Promise<{ page: string }> }) {
  const n = Number((await params).page)
  if (!isMushafPage(n)) return new Response('Not found', { status: 404 })
  return Response.json(await getPageVerses(n), { headers: { 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' } })
}
