/**
 * A surah card — the web's `SurahCard` (quran-index.tsx): the gold star badge wrapped in a reading-progress
 * ring (spring 60/18 on the UI thread) or a primary check once completed, name + meaning, a Makki/Madani tag
 * and the ayah count, the Arabic name on the trailing edge.
 */
import { memo, useEffect, useRef } from 'react'
import { Platform, View } from 'react-native'
import { router } from 'expo-router'
import Svg, { Circle } from 'react-native-svg'
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { surahNamesBn } from '@shared/lib/quran/chapters'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { StarBadge } from '@/components/star-badge'
import { useTheme } from '@/theme/theme'
import { useNarrow } from '@/hooks/use-narrow'
import { gutter, radius, space } from '@/theme/tokens'
import type { ChapterLite } from '@shared/lib/quran/types'
import type { Lang } from '@shared/lib/i18n/t'

const ACircle = Animated.createAnimatedComponent(Circle)

const tag = { makkah: { en: 'Makki', bn: 'মাক্কী', ar: 'مكية' }, madinah: { en: 'Madani', bn: 'মাদানী', ar: 'مدنية' } }

function Ring({ id, value, size }: { id: number; value: number; size: number }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const r = size / 2 - 2
  const C = 2 * Math.PI * r
  const p = useSharedValue(0)
  const lastId = useRef(id)
  useEffect(() => {
    // a recycled cell showing another surah jumps straight to its value; a real change springs (web: 60/18)
    if (lastId.current !== id) {
      lastId.current = id
      p.value = value
    } else p.value = reduced ? withTiming(value, { duration: 160 }) : withSpring(value, { stiffness: 60, damping: 18 })
  }, [id, value, p, reduced])
  const props = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - p.value) }))
  return (
    <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }} pointerEvents="none">
      <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c.border} strokeWidth={2.5} />
      <ACircle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c.primary} strokeWidth={2.5} strokeLinecap="round" strokeDasharray={`${C} ${C}`} animatedProps={props} />
    </Svg>
  )
}

export const SurahRow = memo(function SurahRow({ ch, lang, n, progress = 0, active }: { ch: ChapterLite; lang: Lang; n: (x: number) => string; progress?: number; active?: boolean }) {
  const { c } = useTheme()
  const name = lang === 'bn' ? surahNamesBn[ch.id - 1] : lang === 'ar' ? ch.nameArabic : ch.nameSimple
  const meaning = lang === 'bn' ? (ch.nameBn ?? ch.meaning) : ch.meaning
  const makki = ch.revelationPlace === 'makkah'
  const ayahs = { en: `${ch.versesCount} ayahs`, bn: `${n(ch.versesCount)} আয়াত`, ar: `${ch.versesCount} آية` }[lang]
  const done = progress >= 1
  const narrow = useNarrow()
  return (
    <PressableScale
      haptics="select"
      scaleTo={0.985}
      onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(ch.id) } })}
      accessibilityRole="link"
      accessibilityLabel={`${ch.id}. ${name}, ${meaning}, ${tag[makki ? 'makkah' : 'madinah'][lang]}, ${ayahs}${done ? ', ✓' : progress > 0 ? `, ${Math.round(progress * 100)}%` : ''}`}
      style={{
        marginHorizontal: gutter,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md + 2,
        padding: space.md + 2,
        paddingRight: space.lg,
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: active ? c.primary : c.border,
        // like the theme's level-1 shadow: none on Android, where a blurred shadow per row costs scroll frames
        boxShadow: Platform.OS === 'android' ? undefined : `0px 6px 18px -12px rgba(${c.shadow},${c.dark ? 0.5 : 0.28})`,
      }}>
      <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
        <StarBadge label={n(ch.id)} size={52} />
        {progress > 0 && !done ? <Ring id={ch.id} value={progress} size={52} /> : null}
        {done ? (
          <View style={{ position: 'absolute', top: -2, right: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', boxShadow: `0px 2px 6px rgba(${c.shadow},0.3)` }}>
            <Glyph name="check" size={10} color={c.primaryForeground} weight="bold" />
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="callout" weight="bold" script={lang === 'bn' ? 'bn' : 'en'} numberOfLines={1}>
          {name}
        </Txt>
        {lang !== 'ar' ? (
          <Txt variant="caption" tone="muted" numberOfLines={1} script={lang === 'bn' ? 'bn' : 'en'}>
            {meaning}
          </Txt>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 5 }}>
          <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.pill, backgroundColor: makki ? c.goldSoft : c.accent }}>
            <Txt variant="micro" weight="bold" color={makki ? c.gold : c.primary} style={{ letterSpacing: 0 }}>
              {tag[makki ? 'makkah' : 'madinah'][lang]}
            </Txt>
          </View>
          <Txt variant="micro" weight="semi" tone="muted" style={{ letterSpacing: 0 }}>
            {ayahs}
          </Txt>
        </View>
      </View>
      {narrow ? null : (
        <Txt script="ar" color={c.arabic} style={{ fontFamily: 'Amiri_700Bold', fontSize: 25, lineHeight: 40 }}>
          {ch.nameArabic}
        </Txt>
      )}
    </PressableScale>
  )
})
