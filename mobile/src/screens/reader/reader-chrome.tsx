/**
 * Reader chrome: floating Liquid Glass controls (back · title capsule with where you are and the
 * reading-progress hairline · Aa · play), and a floating glass bottom dock (mini player while audio is queued,
 * otherwise quick actions). Both slide away on scroll-down and return on scroll-up — driven by
 * one shared value on the UI thread; React never re-renders while scrolling.
 */
import { memo } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, FadeOutDown, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReader } from '@shared/lib/stores/reader'
import { chapters } from '@shared/lib/quran/chapters'
import { Glass, GlassGroup, Glyph, PressableScale, Txt, liquidGlass, type GlyphName } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { usePlayer, useHasQueue } from '@/features/audio/store'
import { useReaderUi } from '@/features/reader/ui-store'
import { surahName } from '@/features/reader/format'
import { MiniPlayer, miniEnter, miniExit } from '@/screens/player/mini-player'
import { PlayPauseIcon } from '@/screens/player/play-pause'

export const BAR_H = 54

/** #rrggbb + alpha → #rrggbbaa (palette colours are 6-digit hex) */
export const alpha = (hex: string, a: number) => (hex.length === 7 ? `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}` : hex)

export const TopBar = memo(function TopBar({ hidden, progress, s, juz }: { hidden: SharedValue<number>; progress: SharedValue<number>; s?: number; juz?: number }) {
  const { c, dark } = useTheme()
  const { t, n, lang, rtl } = useI18n()
  const insets = useSafeAreaInsets()
  const inView = useReaderUi((st) => st.inView)
  const h = insets.top + BAR_H
  const bar = useAnimatedStyle(() => ({ transform: [{ translateY: -(h + space.lg) * hidden.value }] }))
  const inner = useAnimatedStyle(() => ({ opacity: 1 - hidden.value * 1.4, transform: [{ scale: 1 - hidden.value * 0.06 }] }))
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, Math.min(1, progress.value)) }] }))

  const viewS = inView ? Number(inView.key.split(':')[0]) : s ?? 1
  const title = juz ? `${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${n(juz)}` : surahName(s ?? 1, lang)
  const sub = inView
    ? juz
      ? `${surahName(viewS, lang)} · ${n(inView.key.split(':')[1])}`
      : `${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${n(inView.j)} · ${t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'صفحة' })} ${n(inView.p)}`
    : juz
      ? ''
      : `${n(chapters[(s ?? 1) - 1]?.versesCount ?? 0)} ${t({ en: 'ayahs', bn: 'আয়াত', ar: 'آية' })}`

  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: h + space.lg, zIndex: 10 }, bar]}>
      {/* scroll-edge scrim: verses fade out under the status bar and the floating glass controls */}
      <LinearGradient pointerEvents="none" colors={[alpha(c.background, dark ? 0.96 : 0.94), alpha(c.background, 0.72), alpha(c.background, 0)]} locations={[0, 0.55, 1]} style={{ position: 'absolute', inset: 0 }} />
      <Animated.View pointerEvents="box-none" style={[{ flex: 1, paddingTop: insets.top + 5, paddingBottom: space.lg + 5, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, gap: space.sm }, inner]}>
        <GlassGroup spacing={10} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1 }}>
          <GlassCircle icon={rtl ? 'chevron.right' : 'chevron.left'} label={t({ en: 'Back', bn: 'ফিরে যান', ar: 'رجوع' })} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <Glass style={{ flex: 1, height: 44, borderRadius: radius.pill }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md }} accessibilityRole="header">
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, maxWidth: '100%' }}>
                <Txt variant="callout" weight="bold" numberOfLines={1} style={{ flexShrink: 1, lineHeight: 19 }}>
                  {title}
                </Txt>
                {s && !juz && lang !== 'ar' ? (
                  <Txt script="ar" color={c.gold} style={{ fontFamily: 'Amiri_700Bold', fontSize: 15, lineHeight: 20 }}>
                    {chapters[s - 1]?.nameArabic}
                  </Txt>
                ) : null}
              </View>
              {sub ? (
                <Txt variant="micro" tone="muted" weight="semi" numberOfLines={1} style={{ letterSpacing: 0.2, lineHeight: 13 }}>
                  {sub}
                </Txt>
              ) : null}
            </View>
            {/* reading progress through the surah / juz (UI thread, scaleX only) */}
            <View pointerEvents="none" style={{ position: 'absolute', left: 18, right: 18, bottom: 3, height: 2, borderRadius: 1, backgroundColor: alpha(c.foreground, 0.08), overflow: 'hidden' }}>
              <Animated.View style={[{ flex: 1, borderRadius: 1, backgroundColor: c.gold, transformOrigin: rtl ? 'right' : 'left' }, fill]} />
            </View>
          </Glass>
          <Glass interactive style={{ flexDirection: 'row', alignItems: 'center', height: 44, borderRadius: radius.pill, paddingHorizontal: 2 }}>
            <BarButton icon="text" label={t({ en: 'Reading settings', bn: 'পড়ার সেটিংস', ar: 'إعدادات القراءة' })} onPress={() => useReaderUi.getState().set({ settings: true })} />
            <PlayButton s={viewS} a={inView ? Number(inView.key.split(':')[1]) : 1} />
          </Glass>
        </GlassGroup>
      </Animated.View>
    </Animated.View>
  )
})

/** a round Liquid Glass button (iOS 26) / frosted circle elsewhere */
function GlassCircle({ icon, label, onPress }: { icon: GlyphName; label: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Glass interactive style={{ width: 44, height: 44, borderRadius: 22 }}>
      <PressableScale onPress={onPress} haptics="tap" scaleTo={0.86} hitSlop={4} accessibilityLabel={label} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Glyph name={icon} size={18} color={c.foreground} weight="semibold" />
      </PressableScale>
    </Glass>
  )
}

function BarButton({ icon, label, onPress }: { icon: GlyphName; label: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} haptics="tap" scaleTo={0.86} hitSlop={4} accessibilityLabel={label} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name={icon} size={18} color={c.foreground} weight="semibold" />
    </PressableScale>
  )
}

function PlayButton({ s, a }: { s: number; a: number }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const playing = usePlayer((st) => st.status === 'playing' || st.status === 'loading')
  const queued = usePlayer((st) => st.status !== 'idle' && !!st.queue)
  return (
    <PressableScale
      onPress={() => {
        const st = usePlayer.getState()
        if (queued) st.toggle()
        else st.playSurah(s, a)
      }}
      haptics="tap"
      scaleTo={0.88}
      accessibilityLabel={playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف مؤقت' }) : t({ en: 'Listen', bn: 'শুনুন', ar: 'استمع' })}
      style={[{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary, marginHorizontal: 1 }, { boxShadow: `0px 6px 14px ${c.glow}` }]}>
      <PlayPauseIcon playing={playing} size={17} color={c.primaryForeground} />
    </PressableScale>
  )
}

/** Floating dock at the bottom: the mini player while audio is queued, else quick actions. */
export const BottomDock = memo(function BottomDock({ hidden, s, a }: { hidden: SharedValue<number>; s: number; a: () => number }) {
  const insets = useSafeAreaInsets()
  const has = useHasQueue()
  const dock = useAnimatedStyle(() => ({ transform: [{ translateY: (110 + insets.bottom) * hidden.value }], opacity: 1 - hidden.value * 0.6 }))
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: gutter - space.sm, right: gutter - space.sm, bottom: Math.max(insets.bottom, space.md) + space.xs, zIndex: 10 }, dock]}>
      {has ? (
        <Animated.View key="mini" entering={miniEnter} exiting={miniExit}>
          <MiniPlayer />
        </Animated.View>
      ) : (
        <Animated.View key="pill" entering={FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness)} exiting={FadeOutDown.duration(160)} style={{ alignItems: 'center' }}>
          <QuickPill s={s} a={a} />
        </Animated.View>
      )}
    </Animated.View>
  )
})

function QuickPill({ s, a }: { s: number; a: () => number }) {
  const { c, shadow } = useTheme()
  const { t } = useI18n()
  const mode = useReader((st) => st.mode)
  const set = useReader((st) => st.set)
  return (
    <View style={[{ borderRadius: radius.pill }, liquidGlass ? null : shadow(3)]}>
    <Glass interactive style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, padding: space.xs + 1, borderRadius: radius.pill }}>
      <PressableScale
        onPress={() => usePlayer.getState().playSurah(s, a())}
        haptics="tap"
        scaleTo={0.94}
        accessibilityLabel={t({ en: 'Listen from here', bn: 'এখান থেকে শুনুন', ar: 'استمع من هنا' })}
        style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 42, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: c.primary }, { boxShadow: `0px 8px 18px ${c.glow}` }]}>
        <Glyph name="play" size={13} color={c.primaryForeground} weight="bold" />
        <Txt variant="caption" weight="bold" color={c.primaryForeground}>
          {t({ en: 'Listen', bn: 'শুনুন', ar: 'استمع' })}
        </Txt>
      </PressableScale>
      <PillIcon
        icon={mode === 'reading' ? 'list' : 'book'}
        label={mode === 'reading' ? t({ en: 'Translation view', bn: 'অনুবাদসহ', ar: 'عرض الترجمة' }) : t({ en: 'Mushaf view', bn: 'মুসহাফ ভিউ', ar: 'عرض المصحف' })}
        onPress={() => {
          haptic.select()
          set({ mode: mode === 'reading' ? 'translation' : 'reading' })
        }}
      />
      <PillIcon icon="text" label={t({ en: 'Reading settings', bn: 'পড়ার সেটিংস', ar: 'إعدادات القراءة' })} onPress={() => useReaderUi.getState().set({ settings: true })} />
    </Glass>
    </View>
  )
}

function PillIcon({ icon, label, onPress }: { icon: GlyphName; label: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} haptics={false} scaleTo={0.88} accessibilityLabel={label} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(c.foreground, 0.06) }}>
      <Glyph name={icon} size={17} color={c.foreground} weight="semibold" />
    </PressableScale>
  )
}
