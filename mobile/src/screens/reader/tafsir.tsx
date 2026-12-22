/**
 * Tafsir for one ayah (`/tafsir/2:255`): the ayah, a commentary picker (Ibn Kathir · Ahsanul
 * Bayaan · Al-Muyassar — the web's TAFSIRS), and the commentary rendered natively from Quran.com
 * HTML via a small allow-list parser. Cached by React Query; graceful offline state.
 */
import { useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import Animated, { FadeIn, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { calmIn } from '@/theme/motion'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { TAFSIRS } from '@shared/lib/reader/quran-api'
import { useReader } from '@shared/lib/stores/reader'
import { chapters } from '@shared/lib/quran/chapters'
import { Chip, Glass, GlassGroup, Glyph, PressableScale, Skeleton, StateView, Txt, liquidGlass, TopEdge, useSheetTopInset } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useVerse } from '@/data/queries'
import { useTafsir } from '@/features/reader/queries'
import { blocksToText, type Block } from '@/features/reader/html'
import { copyText } from '@/features/reader/actions'
import { surahName } from '@/features/reader/format'
import { ToastHost } from '@/features/audio/toast'
import { ArabicAyah } from './arabic-text'

const BAR_H = 60

export function TafsirScreen() {
  const { ref } = useLocalSearchParams<{ ref: string }>()
  const m = String(ref ?? '').match(/^(\d{1,3})[:\-_](\d{1,3})$/)
  const s = m ? Number(m[1]) : 0
  const a = m ? Number(m[2]) : 0
  const valid = s >= 1 && s <= 114 && a >= 1 && a <= (chapters[s - 1]?.versesCount ?? 0)
  const { t } = useI18n()
  const { c } = useTheme()
  if (!valid)
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.background }}>
        <Stack.Screen options={{ headerShown: false }} />
        <StateView icon="tafsir" title={t({ en: 'Ayah not found', bn: 'আয়াত পাওয়া যায়নি', ar: 'الآية غير موجودة' })} action={t({ en: 'Go back', bn: 'ফিরে যান', ar: 'رجوع' })} onAction={() => router.back()} />
      </View>
    )
  return <Tafsir key={`${s}:${a}`} s={s} a={a} />
}

function Tafsir({ s, a }: { s: number; a: number }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const top = useSheetTopInset()
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y
  })
  const font = useReader((st) => st.arabicFont)
  const showBn = useReader((st) => st.showBn)
  const [id, setId] = useState<number>(() => (lang === 'bn' ? 165 : lang === 'ar' ? 16 : 169))
  const verse = useVerse(s, a)
  const q = useTafsir(id, `${s}:${a}`)
  const key = `${s}:${a}`
  const count = chapters[s - 1].versesCount
  const goto = (na: number) => router.setParams({ ref: `${s}:${na}` })
  const meta = TAFSIRS.find((x) => x.id === id)!
  const range = q.data?.verses && q.data.verses.length > 1 ? `${q.data.verses[0]}–${q.data.verses[q.data.verses.length - 1].split(':')[1]}` : null

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: top + BAR_H + space.sm, paddingBottom: insets.bottom + 110, gap: space.lg }}>
        <Animated.View entering={FadeIn.duration(240)} style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.goldSoft, padding: space.lg, gap: space.sm }}>
          {verse.data ? (
            <>
              <ArabicAyah ar={verse.data.ar} n={a} font={font} size={26} />
              <Txt variant="callout" script={lang === 'bn' && showBn && verse.data.bn ? 'bn' : 'en'} weight="regular">
                {lang === 'bn' && verse.data.bn ? verse.data.bn : verse.data.en}
              </Txt>
            </>
          ) : (
            <>
              <Skeleton h={34} />
              <Skeleton h={14} w="80%" />
            </>
          )}
        </Animated.View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingHorizontal: gutter }} style={{ marginHorizontal: -gutter, flexGrow: 0 }}>
          {TAFSIRS.map((x) => (
            <Chip key={x.id} label={`${lang === 'bn' ? x.name.bn : x.name.en} · ${x.lang.toUpperCase()}`} selected={x.id === id} onPress={() => setId(x.id)} />
          ))}
        </ScrollView>

        <View style={{ gap: space.xs }}>
          <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase' }}>
            {meta.full}
          </Txt>
          {range ? (
            <Txt variant="caption" tone="gold" weight="semi">
              {t({ en: `Covers ayahs ${range}`, bn: `আয়াত ${range} একসাথে`, ar: `يشمل الآيات ${range}` })}
            </Txt>
          ) : null}
        </View>

        {q.isError ? (
          <StateView icon="tafsir" title={t({ en: 'Couldn’t load the tafsir', bn: 'তাফসীর লোড হয়নি', ar: 'تعذّر تحميل التفسير' })} body={t({ en: 'Tafsir needs an internet connection. Check it and try again.', bn: 'তাফসীরের জন্য ইন্টারনেট দরকার। সংযোগ দেখে আবার চেষ্টা করুন।', ar: 'يحتاج التفسير إلى اتصال بالإنترنت.' })} action={t({ en: 'Try again', bn: 'আবার চেষ্টা', ar: 'أعد المحاولة' })} onAction={() => q.refetch()} />
        ) : !q.data ? (
          <View style={{ gap: space.sm }}>
            {[96, 88, 100, 72, 94, 60, 90, 84].map((w, i) => (
              <Skeleton key={i} h={14} w={`${w}%`} />
            ))}
          </View>
        ) : q.data.blocks.length ? (
          <Blocks blocks={q.data.blocks} rtlLang={meta.lang === 'ar'} />
        ) : (
          <StateView icon="tafsir" title={t({ en: 'No commentary for this ayah', bn: 'এই আয়াতের তাফসীর নেই', ar: 'لا يوجد تفسير لهذه الآية' })} body={t({ en: 'Try another tafsir, or the previous ayah — commentary often covers a group of ayahs.', bn: 'অন্য তাফসীর বা আগের আয়াত দেখুন।', ar: 'جرّب تفسيرًا آخر أو الآية السابقة.' })} />
        )}
      </Animated.ScrollView>

      {/* the bar and (on Android) the status bar share one edge that the commentary blurs out under */}
      <TopEdge scrollY={y} inset={top} bar={BAR_H} sheet />
      <View style={{ position: 'absolute', top, left: 0, right: 0, height: BAR_H, zIndex: 10, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <IconBtn icon="close" label={t({ en: 'Close', bn: 'বন্ধ', ar: 'إغلاق' })} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt variant="callout" weight="bold" accessibilityRole="header">
            {t({ en: 'Tafsir', bn: 'তাফসীর', ar: 'التفسير' })}
          </Txt>
          <Txt variant="micro" tone="muted" weight="semi">
            {surahName(s, lang)} {n(s)}:{n(a)}
          </Txt>
        </View>
        <IconBtn icon="copy" label={t({ en: 'Copy tafsir', bn: 'তাফসীর কপি', ar: 'نسخ التفسير' })} onPress={() => q.data && copyText(`${meta.full} — Quran ${key}\n\n${blocksToText(q.data.blocks)}`)} />
      </View>

      <GlassGroup spacing={10} style={{ position: 'absolute', left: gutter, right: gutter, bottom: insets.bottom + space.md, flexDirection: 'row', gap: space.sm }}>
        <NavBtn label={t({ en: 'Previous', bn: 'আগের', ar: 'السابقة' })} icon="chevron.left" disabled={a <= 1} onPress={() => goto(a - 1)} />
        <NavBtn label={t({ en: 'Next ayah', bn: 'পরের আয়াত', ar: 'الآية التالية' })} icon="chevron.right" disabled={a >= count} onPress={() => goto(a + 1)} primary />
      </GlassGroup>
      <ToastHost />
    </View>
  )
}

function Blocks({ blocks, rtlLang }: { blocks: Block[]; rtlLang: boolean }) {
  const { c } = useTheme()
  const { lang } = useI18n()
  const items = useMemo(() => blocks.slice(0, 400), [blocks])
  return (
    <View style={{ gap: space.md }}>
      {items.map((b, i) => {
        const rtl = rtlLang || b.rtl
        const size = b.kind === 'h1' ? 21 : b.kind === 'h2' ? 18 : b.kind === 'h3' ? 16 : 16
        const heading = b.kind.startsWith('h')
        const base = rtl
          ? { fontFamily: heading ? 'NotoNaskhArabic_700Bold' : 'NotoNaskhArabic_400Regular', fontSize: size + 2, lineHeight: Math.round((size + 2) * 1.9), writingDirection: 'rtl' as const, textAlign: 'right' as const }
          : { fontFamily: lang === 'bn' || /[\u0980-\u09FF]/.test(b.runs[0]?.text ?? '') ? (heading ? 'HindSiliguri_700Bold' : 'HindSiliguri_400Regular') : heading ? 'Fraunces_600SemiBold' : 'Manrope_400Regular', fontSize: size, lineHeight: Math.round(size * (heading ? 1.35 : 1.7)) }
        return (
          <Animated.View key={i} entering={i < 12 ? calmIn(i, { step: 20 }) : undefined} style={b.kind === 'quote' ? { borderLeftWidth: 3, borderLeftColor: c.gold, paddingLeft: space.md } : b.kind === 'li' ? { flexDirection: 'row', gap: space.sm } : undefined}>
            {b.kind === 'li' ? <Text style={{ color: c.gold, fontSize: 16, lineHeight: 27 }}>•</Text> : null}
            <Text style={[base, { color: heading ? c.foreground : c.foreground, flexShrink: 1, marginTop: heading && i ? space.sm : 0 }]} accessibilityRole={heading ? 'header' : undefined} selectable>
              {b.runs.map((r, j) => (
                <Text
                  key={j}
                  style={[
                    r.ar && !rtl ? { fontFamily: 'Amiri_400Regular', fontSize: size + 3, color: c.arabic } : null,
                    r.bold ? { fontFamily: rtl ? 'NotoNaskhArabic_700Bold' : r.ar ? 'Amiri_700Bold' : lang === 'bn' ? 'HindSiliguri_700Bold' : 'Manrope_700Bold' } : null,
                    r.italic ? { fontStyle: 'italic' } : null,
                    r.sup ? { fontSize: size * 0.7, color: c.mutedForeground } : null,
                  ]}>
                  {r.text}
                </Text>
              ))}
            </Text>
          </Animated.View>
        )
      })}
    </View>
  )
}

function IconBtn({ icon, label, onPress }: { icon: 'close' | 'copy'; label: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} scaleTo={0.88} accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name={icon} size={16} color={c.foreground} weight="semibold" />
    </PressableScale>
  )
}

function NavBtn({ label, icon, onPress, disabled, primary }: { label: string; icon: 'chevron.left' | 'chevron.right'; onPress: () => void; disabled?: boolean; primary?: boolean }) {
  const { c, shadow } = useTheme()
  const { rtl } = useI18n()
  const g = rtl ? (icon === 'chevron.left' ? 'chevron.right' : 'chevron.left') : icon
  return (
    <PressableScale onPress={onPress} disabled={disabled} haptics="select" scaleTo={liquidGlass ? 0.98 : 0.96} accessibilityLabel={label} style={[{ flex: 1, height: 50, borderRadius: radius.pill }, liquidGlass ? null : shadow(2)]}>
      {/* floating over the commentary: interactive Liquid Glass on iOS 26 (primary tinted), solid elsewhere */}
      <Glass interactive tint={primary ? c.primary : undefined} pointerEvents="none" style={[{ flex: 1, borderRadius: radius.pill, flexDirection: icon === 'chevron.left' ? 'row' : 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: space.sm }, !liquidGlass && primary && { backgroundColor: c.primary, borderWidth: 0 }]}>
        <Glyph name={g} size={14} color={primary && !liquidGlass ? c.primaryForeground : primary ? c.primary : c.foreground} weight="bold" />
        <Txt variant="callout" weight="bold" color={primary && !liquidGlass ? c.primaryForeground : primary ? c.primary : c.foreground}>
          {label}
        </Txt>
      </Glass>
    </PressableScale>
  )
}
