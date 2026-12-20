import { ImageResponse } from 'next/og'
import { badRequest } from '@/lib/api/http'
import { withRateLimit } from '@/lib/api/ratelimit'
import { bnShapesCorrectly, loadArabicFont, loadBanglaFont, plainArabic } from '@/lib/content/og'
import { chapters } from '@/lib/quran/chapters'
import { getVerses } from '@/lib/quran/data'
import { parseAyahCardParams } from '@/lib/reader/ayah-card-params'
import { CARD_THEMES } from '@/lib/reader/card-themes'
import { site } from '@/lib/site'

export { OPTIONS } from '@/lib/api/http'

const W = 1080
const H = 1350
/** Ayah text never changes: let browsers/CDNs keep a rendered card for a long time. */
const CARD_CACHE = 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800'
/** a card rendered without a font it needed (fetch failed) must not be pinned in the CDN for a year */
const DEGRADED_CACHE = 'public, max-age=60, s-maxage=60'

/** Satori lays text out left-to-right word by word (it ignores `direction: rtl` for word order), so Arabic is emitted one word per flex item in a row-reverse container: right-to-left order, letters still shaped inside each word. */
function ArabicLine({ text, size, color, gap, lineHeight = 1.7 }: { text: string; size: number; color: string; gap: number; lineHeight?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', width: '100%', columnGap: gap, fontFamily: 'Tajawal', fontSize: size, lineHeight, color }}>
      {text.split(' ').map((w, i) => (
        <div key={i} style={{ display: 'flex' }}>{w}</div>
      ))}
    </div>
  )
}

const clip = (s: string, max: number) => {
  if (s.length <= max) return s
  const cut = s.slice(0, max).replace(/\s+\S*$/, '')
  return `${cut} …`
}

/**
 * GET /api/ayah-card?surah=2&ayah=255&lang=en|bn|ar&theme=emerald|parchment|midnight → 1080×1350 PNG.
 * Satori cannot shape Bangla conjuncts / pre-base vowels (see lib/content/og.tsx), so a Bangla translation that would
 * render broken falls back to the English one (the reference line stays Bangla-free for the same reason).
 */
export const GET = withRateLimit(async function GET(req: Request) {
  const parsed = parseAyahCardParams(new URL(req.url).searchParams, (s) => chapters[s - 1]?.versesCount)
  if (!parsed.ok) return badRequest(parsed.error)
  const { surah, ayah, lang, theme } = parsed.value
  const th = CARD_THEMES[theme]
  const verses = await getVerses(surah)
  const v = verses[ayah - 1]
  if (!v) return badRequest('Ayah not found')

  const ch = chapters[surah - 1]
  const [arFont, bnFont] = await Promise.all([loadArabicFont(), lang === 'bn' ? loadBanglaFont() : Promise.resolve(null)])
  const bnOk = lang === 'bn' && !!bnFont && !!v.bn && bnShapesCorrectly(v.bn)
  const degraded = !arFont || (lang === 'bn' && !bnFont)
  const translation = lang === 'ar' ? '' : bnOk ? v.bn : v.en
  const arabic = clip(plainArabic(v.ar), 560)
  const arSize = arabic.length > 420 ? 36 : arabic.length > 260 ? 44 : arabic.length > 140 ? 56 : arabic.length > 70 ? 68 : 80
  const trText = clip(translation, 520)
  const trSize = trText.length > 380 ? 28 : trText.length > 220 ? 32 : 38
  const title = lang === 'ar' ? ch.nameArabic : ch.nameSimple
  const ref = lang === 'ar' ? `${ch.nameArabic} · ${surah}:${ayah}` : `${title} · ${surah}:${ayah}`
  const showArabicFont = !!arFont
  const trFamily = bnOk ? 'Hind' : 'Tajawal'

  const fonts: { name: string; data: ArrayBuffer; style: 'normal'; weight: 400 }[] = []
  if (arFont) fonts.push({ name: 'Tajawal', data: arFont, style: 'normal', weight: 400 })
  if (bnOk && bnFont) fonts.push({ name: 'Hind', data: bnFont, style: 'normal', weight: 400 })

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '84px 84px 72px', background: `linear-gradient(160deg, ${th.bg[0]} 0%, ${th.bg[1]} 100%)`, color: th.text, position: 'relative' }}>
        <div style={{ position: 'absolute', left: 36, top: 36, right: 36, bottom: 36, border: `2px solid ${th.accent}55`, borderRadius: 36, display: 'flex' }} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: th.accent, fontSize: 30, fontWeight: 700, letterSpacing: 2 }}>
            <div style={{ width: 44, height: 44, borderRadius: 44, background: th.accent, color: th.bg[1], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 800 }}>N</div>
            <div style={{ display: 'flex' }}>{site.name.toUpperCase()}</div>
          </div>
          {showArabicFont && <ArabicLine text={ch.nameArabic} size={44} color={th.accent} gap={14} lineHeight={1.3} />}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 44, width: '100%' }}>
          {showArabicFont && <ArabicLine text={arabic} size={arSize} color={th.arabic} gap={Math.round(arSize * 0.3)} />}
          {trText && <div style={{ display: 'flex', width: '100%', height: 2, background: `${th.accent}66`, maxWidth: 160 }} />}
          {trText && (
            <div style={{ display: 'flex', justifyContent: 'center', width: '100%', fontFamily: trFamily, fontSize: trSize, lineHeight: 1.5, color: th.text, textAlign: 'center' }}>{trText}</div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', ...(lang === 'ar' && arFont ? { fontFamily: 'Tajawal' } : {}), fontSize: 34, fontWeight: 700, color: th.accent }}>{ref}</div>
          <div style={{ display: 'flex', fontSize: 24, color: th.muted }}>{site.url.replace(/^https?:\/\//, '')}</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts, headers: { 'Cache-Control': degraded ? DEGRADED_CACHE : CARD_CACHE, 'Access-Control-Allow-Origin': '*', 'X-Card-Translation': lang === 'ar' ? 'none' : bnOk ? 'bn' : 'en' } },
  )
})
