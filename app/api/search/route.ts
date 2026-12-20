import { NextResponse } from 'next/server'
import { searchQuran, type SearchLang } from '@/lib/quran/search'

const int = (v: string | null, max: number) => {
  const n = Math.trunc(Number(v))
  return Number.isFinite(n) && n >= 1 && n <= max ? n : undefined
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') ?? '').slice(0, 200)
  const limit = Math.max(1, Math.min(100, Math.trunc(Number(searchParams.get("limit") ?? 30)) || 30))
  const lang = searchParams.get('lang')
  const result = await searchQuran(q, limit, {
    surah: int(searchParams.get('surah'), 114),
    juz: int(searchParams.get('juz'), 30),
    exact: searchParams.get('exact') === '1',
    lang: lang === 'ar' || lang === 'en' || lang === 'bn' ? (lang as SearchLang) : 'auto',
  })
  return NextResponse.json(result, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } })
}
