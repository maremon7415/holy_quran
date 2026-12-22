/**
 * Surah opening: a gilded hero card (girih pattern, 8-point star frame, Arabic name), the facts,
 * play/favourite/about actions, the chapter summary (expands), and the Bismillah in its own
 * ornamental cartouche (every surah but 1 — where it is ayah 1 — and 9).
 */
import { memo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Path, Polygon } from 'react-native-svg'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { calmIn, calmLayout } from '@/theme/motion'
import { useAppStore } from '@shared/lib/store'
import { useReader } from '@shared/lib/stores/reader'
import { chapters, surahNamesBn, toArabicDigits } from '@shared/lib/quran/chapters'
import { GirihPattern, Glass, Glyph, PressableScale, Txt, liquidGlass } from '@/components/ui'
import { PlayPauseIcon } from '@/screens/player/play-pause'
import { router } from 'expo-router'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useChapter, useJuzs } from '@/data/queries'
import { usePlayer } from '@/features/audio/store'
import { BISMILLAH, place, surahMeaning, surahName } from '@/features/reader/format'
import { arabicStyle } from './arabic-text'

const GOLD = '#f6dc90'
const STAR = '50,2 63.6,17.2 84,16 82.8,36.4 98,50 82.8,63.6 84,84 63.6,82.8 50,98 36.4,82.8 16,84 17.2,63.6 2,50 17.2,36.4 16,16 36.4,17.2'

export const SurahHeader = memo(function SurahHeader({ s, compact }: { s: number; /** juz page: a lighter divider for surahs that start mid-list */ compact?: boolean }) {
  const ch = chapters[s - 1]
  const showBismillah = s !== 1 && s !== 9
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: compact ? space.xxl : space.sm, paddingBottom: space.md, gap: space.lg }}>
      <Hero s={s} />
      {showBismillah && ch ? <Bismillah /> : null}
    </View>
  )
})

function Hero({ s }: { s: number }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const ch = chapters[s - 1]
  const { data: full } = useChapter(s)
  const { data: juzs } = useJuzs()
  const juzSpan = juzs ? juzs.filter((j) => String(s) in j.map).map((j) => j.juz) : []
  const range = (a: number, b: number) => (a === b ? n(a) : `${n(a)}–${n(b)}`)
  const [about, setAbout] = useState(false)
  const fav = useAppStore((st) => st.favoriteSurahs.includes(s))
  const playing = usePlayer((st) => st.queue?.surah === s && (st.status === 'playing' || st.status === 'loading'))
  const queued = usePlayer((st) => st.queue?.surah === s && st.status !== 'idle')
  const summary = lang === 'bn' ? full?.summaryBn || full?.summaryEn : full?.summaryEn
  const facts = [
    t(place[ch.revelationPlace as 'makkah' | 'madinah'] ?? place.makkah),
    `${n(ch.versesCount)} ${t({ en: 'ayahs', bn: 'আয়াত', ar: 'آية' })}`,
    full ? `${t({ en: 'Revealed', bn: 'অবতরণ', ar: 'ترتيب النزول' })} #${n(full.revelationOrder)}` : null,
    juzSpan.length ? `${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${range(juzSpan[0], juzSpan[juzSpan.length - 1])}` : null,
    `${t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'صفحة' })} ${range(ch.pages[0], ch.pages[1] ?? ch.pages[0])}`,
  ].filter(Boolean) as string[]

  return (
    <Animated.View layout={calmLayout} style={{ borderRadius: radius.xxl, borderCurve: 'continuous', overflow: 'hidden' }}>
      <LinearGradient colors={c.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.lg }}>
        <GirihPattern color={GOLD} opacity={0.1} size={110} />
        <Frame />
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: 54, height: 54, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs }}>
            <Svg width={54} height={54} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
              <Polygon points={STAR} fill="rgba(246,220,144,0.12)" stroke={GOLD} strokeWidth={3} />
            </Svg>
            <Txt variant="callout" weight="bold" color={GOLD} style={{ fontVariant: ['tabular-nums'] }}>
              {n(s)}
            </Txt>
          </View>
          <Txt script="ar" center color={GOLD} style={{ fontFamily: 'Amiri_700Bold', fontSize: 40, lineHeight: 80 }} accessibilityRole="header">
            {`سُورَةُ ${ch.nameArabic}`}
          </Txt>
          <Txt variant="title" script="display" weight="bold" color="#ffffff" center>
            {surahName(s, lang === 'ar' ? 'en' : lang)}
          </Txt>
          <Txt variant="callout" center color="rgba(255,255,255,0.78)" style={{ marginTop: 2 }}>
            {surahMeaning(s, lang)}
          </Txt>
          {lang === 'en' ? (
            <Txt variant="caption" script="bn" center color="rgba(255,255,255,0.62)">
              {`সূরা ${surahNamesBn[s - 1]}${ch.nameBn ? ` (${ch.nameBn})` : ''}`}
            </Txt>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.xs + 2, marginTop: space.md }}>
            {facts.map((f) => (
              <Glass key={f} variant="clear" style={[{ paddingHorizontal: space.sm + 2, height: 26, borderRadius: radius.pill, justifyContent: 'center' }, !liquidGlass && { backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(246,220,144,0.25)' }]}>
                <Txt variant="micro" weight="bold" color="rgba(255,255,255,0.92)" style={{ letterSpacing: 0.2 }}>
                  {f}
                </Txt>
              </Glass>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, marginTop: space.lg }}>
            <PressableScale
              onPress={() => {
                const st = usePlayer.getState()
                if (queued) st.toggle()
                else st.playSurah(s, 1)
              }}
              accessibilityLabel={playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف مؤقت' }) : t({ en: 'Play surah', bn: 'সূরা শুনুন', ar: 'تشغيل السورة' })}
              haptics="firm"
              scaleTo={liquidGlass ? 0.97 : 0.95}
              style={{ borderRadius: radius.pill }}>
              {/* iOS 26: gold-tinted interactive Liquid Glass capsule; elsewhere the solid gold pill */}
              <Glass interactive tint={GOLD} pointerEvents="none" style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 44, paddingHorizontal: space.xl, borderRadius: radius.pill }, !liquidGlass && { backgroundColor: GOLD, borderWidth: 0 }]}>
                <PlayPauseIcon playing={playing} size={16} color={liquidGlass ? GOLD : '#3a2a06'} />
                <Txt variant="callout" weight="bold" color={liquidGlass ? '#ffffff' : '#3a2a06'}>
                  {playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف' }) : queued ? t({ en: 'Resume', bn: 'চালিয়ে যান', ar: 'متابعة' }) : t({ en: 'Play surah', bn: 'সূরা শুনুন', ar: 'تشغيل السورة' })}
                </Txt>
              </Glass>
            </PressableScale>
            <HeroIcon
              icon={fav ? 'heart.fill' : 'heart'}
              active={fav}
              label={t({ en: 'Favourite', bn: 'প্রিয়', ar: 'المفضلة' })}
              onPress={() => {
                haptic.firm()
                useAppStore.getState().toggleFavoriteSurah(s)
              }}
            />
            <HeroIcon icon="book" label={t({ en: 'Open as a book', bn: 'বই আকারে খুলুন', ar: 'افتح في المصحف' })} onPress={() => router.push(`/mushaf/${ch.pages[0]}` as never)} />
            {summary ? <HeroIcon icon="info" active={about} label={t({ en: 'About this surah', bn: 'সূরা পরিচিতি', ar: 'عن السورة' })} onPress={() => setAbout((x) => !x)} /> : null}
          </View>
        </View>
        {about && summary ? (
          <Animated.View entering={calmIn()} exiting={FadeOut.duration(140)} style={{ marginTop: space.lg, padding: space.md, borderRadius: radius.lg, backgroundColor: 'rgba(0,0,0,0.18)' }}>
            <Txt variant="callout" color="rgba(255,255,255,0.9)" script={lang === 'bn' && full?.summaryBn ? 'bn' : 'en'}>
              {summary}
            </Txt>
          </Animated.View>
        ) : null}
      </LinearGradient>
    </Animated.View>
  )
}

function HeroIcon({ icon, label, onPress, active }: { icon: 'heart' | 'heart.fill' | 'info' | 'book'; label: string; onPress: () => void; active?: boolean }) {
  return (
    <PressableScale onPress={onPress} haptics={false} scaleTo={liquidGlass ? 0.94 : 0.9} accessibilityLabel={label} accessibilityState={{ selected: !!active }} style={{ width: 44, height: 44, borderRadius: 22 }}>
      <Glass interactive variant="clear" tint={active ? GOLD : undefined} pointerEvents="none" style={[{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, !liquidGlass && { backgroundColor: active ? 'rgba(246,220,144,0.22)' : 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(246,220,144,0.3)' }]}>
        <Glyph name={icon} size={17} color={GOLD} weight="semibold" />
      </Glass>
    </PressableScale>
  )
}

/** thin gold inner frame with star corners (border + four undistorted stars; no stretched SVG) */
function Frame() {
  const star = (pos: object) => (
    <Svg width={12} height={12} viewBox="0 0 100 100" style={[{ position: 'absolute' }, pos]}>
      <Polygon points={STAR} fill={GOLD} opacity={0.6} />
    </Svg>
  )
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 10, left: 10, right: 10, bottom: 10 }}>
      <View style={{ position: 'absolute', inset: 0, borderRadius: radius.xxl - 10, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: 'rgba(246,220,144,0.28)' }} />
      {star({ top: -6, left: -6 })}
      {star({ top: -6, right: -6 })}
      {star({ bottom: -6, left: -6 })}
      {star({ bottom: -6, right: -6 })}
    </View>
  )
}

/** Bismillah in an ornamental cartouche */
export function Bismillah() {
  const { c } = useTheme()
  const font = useReader((s) => s.arabicFont)
  const size = useReader((s) => s.arabicSize)
  const st = arabicStyle(font, Math.min(34, Math.max(26, size * 0.9)))
  return (
    <Animated.View entering={FadeIn.duration(320)} style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm }}>
      <Svg width="100%" height={st.lineHeight! + 24} viewBox="0 0 340 80" preserveAspectRatio="none" style={{ position: 'absolute' }}>
        <Path d="M30 8 H310 Q326 8 330 24 L336 40 L330 56 Q326 72 310 72 H30 Q14 72 10 56 L4 40 L10 24 Q14 8 30 8 Z" fill={c.goldSoft} stroke={c.gold} strokeOpacity={0.45} strokeWidth={1.2} />
        <Path d="M40 14 H300 Q316 14 320 28 L324 40 L320 52 Q316 66 300 66 H40 Q24 66 20 52 L16 40 L20 28 Q24 14 40 14 Z" fill="none" stroke={c.gold} strokeOpacity={0.25} strokeWidth={0.8} />
      </Svg>
      <Txt script="ar" center style={[st, { textAlign: 'center', color: c.arabic, paddingHorizontal: space.xxl }]} accessibilityLabel="Bismillah ar-Rahman ar-Raheem" allowFontScaling={false}>
        {BISMILLAH}
      </Txt>
    </Animated.View>
  )
}

export { toArabicDigits }
