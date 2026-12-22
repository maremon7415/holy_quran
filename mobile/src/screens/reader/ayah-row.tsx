/**
 * One ayah in translation mode. Subscribes only to what it shows: reader prefs (shallow), whether
 * it is the recited ayah, the recited word (null for every other row), its bookmark and the
 * deep-link glow — so audio ticks re-render one row, never the list.
 */
import { memo, useCallback } from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useShallow } from 'zustand/react/shallow'
import { useReader, isBtOn } from '@shared/lib/stores/reader'
import { Glyph, Icon, PressableScale, Skeleton, Txt } from '@/components/ui'
import { StarBadge } from '@/components/star-badge'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import type { VerseRow } from '@/data/quran-db'
import { useIsCurrentAyah, useCurrentWord, usePlayer } from '@/features/audio/store'
import { playWord } from '@/features/audio/word-audio'
import { useIsBookmarked, toggleBookmark } from '@/features/reader/actions'
import { openNote, useHasNote } from '@/features/reader/notes'
import { useTajweed, useWbw } from '@/features/reader/queries'
import { useReaderUi } from '@/features/reader/ui-store'
import { ayahMarker } from '@/features/reader/format'
import { ArabicAyah, arabicStyle } from './arabic-text'
import { effectiveComfort } from '@shared/lib/reader/comfort'

const FLASH = {
  animationName: { '0%': { opacity: 0 }, '12%': { opacity: 1 }, '70%': { opacity: 1 }, '100%': { opacity: 0 } },
  animationDuration: '2600ms',
  animationFillMode: 'forwards',
} as const

export const AyahRow = memo(function AyahRow({ v, showRef, onTap }: { v: VerseRow; /** show "s:a" (juz pages) */ showRef?: boolean; onTap: () => void }) {
  const { c } = useTheme()
  const { n, lang, t } = useI18n()
  const key = `${v.s}:${v.a}`
  const p = useReader(
    useShallow((s) => ({ font: s.arabicFont, size: s.arabicSize, tsize: s.transSize, spacing: s.lineSpacing, easy: s.easyRead, showEn: s.showEn, showBn: s.showBn, showTl: s.showTl, showBt: s.showBt, ed: s.enEdition, tajweed: s.tajweed, wbw: s.wordByWord, wbwLang: s.wbwLang })),
  )
  const current = useIsCurrentAyah(key)
  const word = useCurrentWord(key)
  const playing = usePlayer((s) => s.currentKey === key && (s.status === 'playing' || s.status === 'loading'))
  const flash = useReaderUi((s) => (s.flash === key ? s.flashNonce : 0))
  const saved = useIsBookmarked(v.s, v.a)
  const noted = useHasNote(v.s, v.a)
  const tj = useTajweed(v.s, p.tajweed)
  const wbw = useWbw(v.s, p.wbwLang, p.wbw)
  const words = p.wbw ? wbw.data?.[key] : undefined

  const openActions = useCallback(() => {
    haptic.firm()
    useReaderUi.getState().set({ actions: v })
  }, [v])

  const onPlay = () => {
    const st = usePlayer.getState()
    if (st.currentKey === key && st.status !== 'idle') st.toggle()
    else st.playSurah(v.s, v.a)
  }

  const en = p.ed === 'haleem' && v.enH ? v.enH : v.en
  const cf = effectiveComfort({ arabicSize: p.size, transSize: p.tsize, lineSpacing: p.spacing, easyRead: p.easy })
  const tsize = cf.transSize
  const ls = cf.lineScale
  const label = `${t({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} ${n(v.a)}`

  return (
    // not one accessible element: a screen reader has to reach the ayah, its translations and each button (the long press is also "More actions")
    <Pressable accessible={false} onPress={onTap} onLongPress={openActions} delayLongPress={320} style={{ paddingHorizontal: gutter - space.sm, paddingVertical: space.xs }}>
      {({ pressed }) => (
        <View style={{ paddingHorizontal: space.sm, paddingTop: space.md, paddingBottom: space.lg, borderRadius: radius.xl, borderCurve: 'continuous' }}>
          {/* recited-ayah wash + accent */}
          <Animated.View
            pointerEvents="none"
            style={{ position: 'absolute', inset: 0, borderRadius: radius.xl, backgroundColor: c.highlight, borderWidth: 1, borderColor: c.glow, opacity: current ? 1 : pressed ? 0.55 : 0, transitionProperty: 'opacity', transitionDuration: current ? 260 : 160 }}
          />
          {flash ? <Animated.View key={flash} pointerEvents="none" style={[{ position: 'absolute', inset: 0, borderRadius: radius.xl, backgroundColor: c.goldSoft, borderWidth: 1.5, borderColor: c.gold }, FLASH]} /> : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm }}>
            <StarBadge label={showRef ? `${n(v.s)}:${n(v.a)}` : n(v.a)} size={showRef ? 44 : 36} active={current} />
            {v.sj ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, height: 24, borderRadius: radius.pill, backgroundColor: c.goldSoft }}>
                <Txt variant="micro" weight="bold" tone="gold">
                  ۩ {t({ en: 'Sajdah', bn: 'সিজদা', ar: 'سجدة' })}
                </Txt>
              </View>
            ) : null}
            <View style={{ flex: 1 }} />
            <RowButton icon={playing ? 'pause' : 'play'} label={`${playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف مؤقت' }) : t({ en: 'Play from here', bn: 'এখান থেকে শুনুন', ar: 'تشغيل من هنا' })}, ${label}`} onPress={onPlay} tint={current ? c.primary : c.mutedForeground} />
            <RowButton icon={saved ? 'bookmark.fill' : 'bookmark'} label={`${t({ en: 'Bookmark', bn: 'বুকমার্ক', ar: 'حفظ' })}, ${label}`} selected={saved} onPress={() => toggleBookmark(v.s, v.a)} tint={saved ? c.gold : c.mutedForeground} firm />
            {noted ? (
              <PressableScale onPress={() => openNote(v.s, v.a)} haptics="tap" scaleTo={0.86} hitSlop={8} accessibilityLabel={t({ en: 'Edit note', bn: 'নোট সম্পাদনা', ar: 'تعديل الملاحظة' })} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="note" size={22} />
              </PressableScale>
            ) : null}
            <RowButton icon="more" label={`${t({ en: 'More actions', bn: 'আরও', ar: 'المزيد' })}, ${label}`} onPress={openActions} tint={c.mutedForeground} />
          </View>

          {p.wbw && words ? (
            <WordGrid words={words} word={word} font={p.font} size={cf.arabicSize} n={v.a} mlang={p.wbwLang} />
          ) : p.wbw && wbw.isLoading ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, direction: 'rtl' }}>
              {[64, 48, 80, 56, 70].map((w, i) => (
                <Skeleton key={i} w={w} h={54} r={radius.md} />
              ))}
            </View>
          ) : (
            <ArabicAyah ar={v.ar} n={v.a} font={p.font} size={cf.arabicSize} lineScale={ls} tajweed={p.tajweed ? tj.data?.[key] : null} word={current ? word : null} />
          )}

          <View style={{ gap: space.sm + 2, marginTop: space.md }}>
            {isBtOn(p.showBt, lang) && v.bt ? (
              <Txt script="bn" style={{ fontSize: tsize - 1, lineHeight: Math.round((tsize - 1) * 1.7 * ls), color: c.primary }} weight="medium">
                {v.bt}
              </Txt>
            ) : null}
            {p.showTl && v.tl ? (
              <Txt script="en" tone="muted" style={{ fontSize: tsize - 2, lineHeight: Math.round((tsize - 2) * 1.55 * ls), fontStyle: 'italic' }} weight="regular">
                {v.tl}
              </Txt>
            ) : null}
            {p.showEn && en ? (
              <Txt script="en" style={{ fontSize: tsize, lineHeight: Math.round(tsize * 1.58 * ls) }} weight="regular">
                {en}
              </Txt>
            ) : null}
            {p.showBn && v.bn ? (
              <Txt script="bn" style={{ fontSize: tsize + 1, lineHeight: Math.round((tsize + 1) * 1.7 * ls) }} weight="regular">
                {v.bn}
              </Txt>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  )
})

function RowButton({ icon, label, onPress, tint, firm, selected }: { icon: 'play' | 'pause' | 'bookmark' | 'bookmark.fill' | 'more'; label: string; onPress: () => void; tint: string; firm?: boolean; selected?: boolean }) {
  return (
    <PressableScale onPress={onPress} haptics={firm ? false : 'tap'} scaleTo={0.86} hitSlop={8} accessibilityLabel={label} accessibilityState={selected == null ? undefined : { selected }} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name={icon} size={17} color={tint} weight="semibold" />
    </PressableScale>
  )
}

interface Wbw {
  position: number
  ar: string
  tl: string | null
  tr: string | null
  audio: string | null
}

/** Word-by-word tiles (RTL flow). Tap a word to hear it; the recited word lights up. */
const WordGrid = memo(function WordGrid({ words, word, font, size, n, mlang }: { words: Wbw[]; word: number | null; font: Parameters<typeof arabicStyle>[0]; size: number; n: number; mlang: string }) {
  const { c } = useTheme()
  const ar = arabicStyle(font, Math.round(size * 0.72))
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2, direction: 'rtl' }}>
      {words.map((w) => {
        const on = w.position === word
        return (
          <PressableScale
            key={w.position}
            haptics="select"
            scaleTo={0.92}
            onPress={() => playWord(w.audio)}
            accessibilityLabel={`${w.ar} — ${w.tr ?? ''}`}
            style={{ alignItems: 'center', paddingHorizontal: space.sm, paddingVertical: space.xs, borderRadius: radius.md, borderWidth: 1, borderColor: on ? c.wordActive : c.border, backgroundColor: on ? c.highlight : c.card, minWidth: 54 }}>
            <Text accessibilityLanguage="ar" style={[ar, { textAlign: 'center', color: on ? c.wordActive : c.arabic }]} allowFontScaling={false}>
              {w.ar}
            </Text>
            {w.tr ? (
              <Txt script={mlang === 'bn' ? 'bn' : 'en'} variant="micro" weight="semi" tone="muted" center style={{ letterSpacing: 0, maxWidth: 120 }} numberOfLines={2}>
                {w.tr}
              </Txt>
            ) : null}
          </PressableScale>
        )
      })}
      <View style={{ justifyContent: 'center', paddingHorizontal: space.xs }}>
        <Text style={[ar, { color: c.gold }]}>{ayahMarker(n).trim()}</Text>
      </View>
    </View>
  )
})
