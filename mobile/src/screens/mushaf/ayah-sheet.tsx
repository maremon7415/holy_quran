/** What a long-pressed ayah opens: its meaning and the actions used most. "More" leads to the reader's full ayah menu. */
import { ScrollView, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useReader, isBtOn } from '@shared/lib/stores/reader'
import { Glyph, PressableScale, Skeleton, Txt, type GlyphName } from '@/components/ui'
import { useVerse } from '@/data/queries'
import { usePlayer } from '@/features/audio/store'
import { useMushafUi } from '@/features/mushaf/store'
import { shareAyah, toggleBookmark, useIsBookmarked } from '@/features/reader/actions'
import { surahName } from '@/features/reader/format'
import { useReaderUi } from '@/features/reader/ui-store'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { arabicStyle } from '../reader/arabic-text'
import { Sheet } from '../reader/sheet'

const close = () => useMushafUi.setState({ selected: null })
/** navigation and other sheets wait until this modal has left (iOS cannot stack them) */
const after = (run: () => void) => {
  close()
  setTimeout(run, 360)
}

export function AyahSheet() {
  const key = useMushafUi((s) => s.selected)
  const { n, lang } = useI18n()
  const [s, a] = (key ?? '1:1').split(':').map(Number)
  return (
    <Sheet open={!!key} onClose={close} max={0.7} title={`${surahName(s, lang)} ${n(s)}:${n(a)}`}>
      {key ? <Body s={s} a={a} /> : <View style={{ height: 260 }} />}
    </Sheet>
  )
}

function Action({ icon, label, onPress, on }: { icon: GlyphName; label: string; onPress: () => void; on?: boolean }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} scaleTo={0.92} accessibilityLabel={label} accessibilityState={{ selected: !!on }} style={{ flex: 1, alignItems: 'center', gap: space.xs + 2, paddingVertical: space.xs }}>
      <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.goldSoft : c.secondary }}>
        <Glyph name={icon} size={19} color={on ? c.gold : c.foreground} weight="semibold" />
      </View>
      <Txt variant="micro" weight="bold" center numberOfLines={1} style={{ letterSpacing: 0 }}>
        {label}
      </Txt>
    </PressableScale>
  )
}

function Body({ s, a }: { s: number; a: number }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const { data: v } = useVerse(s, a)
  const prefs = useReader()
  const saved = useIsBookmarked(s, a)
  const playing = usePlayer((p) => p.currentKey === `${s}:${a}` && (p.status === 'playing' || p.status === 'loading'))
  const bangla = v && (prefs.showBn || lang === 'bn') ? (
    <View style={{ gap: space.xs }}>
      {isBtOn(prefs.showBt, lang) && v.bt ? <Txt variant="callout" tone="muted" script="bn">{v.bt}</Txt> : null}
      {v.bn ? <Txt variant="subheading" script="bn">{v.bn}</Txt> : null}
    </View>
  ) : null
  const st = arabicStyle(prefs.arabicFont, 27)
  return (
    <>
      <View style={{ flexDirection: 'row', paddingHorizontal: space.md, paddingBottom: space.md }}>
        <Action
          icon={playing ? 'pause' : 'play'}
          label={playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف' }) : t({ en: 'Listen', bn: 'শুনুন', ar: 'استمع' })}
          onPress={() => {
            close()
            if (playing) usePlayer.getState().pause()
            else usePlayer.getState().playSurah(s, a)
          }}
        />
        <Action icon="book" label={t({ en: 'Tafsir', bn: 'তাফসীর', ar: 'التفسير' })} onPress={() => after(() => router.push({ pathname: '/tafsir/[ref]', params: { ref: `${s}:${a}` } }))} />
        <Action on={saved} icon={saved ? 'bookmark.fill' : 'bookmark'} label={saved ? t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'محفوظة' }) : t({ en: 'Save', bn: 'সংরক্ষণ', ar: 'حفظ' })} onPress={() => toggleBookmark(s, a)} />
        <Action icon="share" label={t({ en: 'Share', bn: 'শেয়ার', ar: 'مشاركة' })} onPress={() => v && void shareAyah(v)} />
        <Action icon="more" label={t({ en: 'More', bn: 'আরও', ar: 'المزيد' })} onPress={() => v && after(() => useReaderUi.getState().set({ actions: v }))} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.lg, gap: space.lg }}>
        {v ? (
          <>
            <Text accessibilityLanguage="ar" allowFontScaling={false} style={[st, { color: c.arabic, padding: space.md, borderRadius: radius.lg, backgroundColor: c.secondary }]}>
              {v.ar.trim()}
            </Text>
            {lang === 'bn' ? bangla : null}
            {prefs.showTl && v.tl ? <Txt variant="callout" tone="muted" script="en" style={{ fontStyle: 'italic' }}>{v.tl}</Txt> : null}
            {prefs.showEn || lang === 'en' ? <Txt variant="body" script="en">{prefs.enEdition === 'haleem' && v.enH ? v.enH : v.en}</Txt> : null}
            {lang !== 'bn' ? bangla : null}
          </>
        ) : (
          <View style={{ gap: space.md }}>
            <Skeleton h={90} r={radius.lg} />
            <Skeleton h={16} />
            <Skeleton h={16} w="70%" />
          </View>
        )}
      </ScrollView>
    </>
  )
}
