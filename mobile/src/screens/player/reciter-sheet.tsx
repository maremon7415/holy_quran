/** Reciter picker (same catalogue & ids as the web; the choice lives in useReader → synced). */
import { memo } from 'react'
import { FlatList, View } from 'react-native'
import { useReader } from '@shared/lib/stores/reader'
import { reciters, monogram, reciterName, reciterNote, reciterStyle, type Reciter } from '@shared/lib/audio/reciters'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { Sheet } from '@/screens/reader/sheet'

export function ReciterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const rid = useReader((s) => s.reciterId)
  return (
    <Sheet open={open} onClose={onClose} title={t({ en: 'Reciter', bn: 'ক্বারী', ar: 'القارئ' })} subtitle={t({ en: 'Word-synced reciters highlight each word as it is recited', bn: 'শব্দ-সিঙ্ক ক্বারীদের তিলাওয়াতে প্রতিটি শব্দ হাইলাইট হয়', ar: 'القرّاء المتزامنون يُبرزون كل كلمة أثناء التلاوة' })} height={0.8}>
      <FlatList
        data={reciters}
        keyExtractor={(r) => String(r.id)}
        initialScrollIndex={Math.max(0, reciters.findIndex((r) => r.id === rid) - 2)}
        getItemLayout={(_, i) => ({ length: 72, offset: 72 * i, index: i })}
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xl }}
        renderItem={({ item }) => (
          <ReciterRow
            r={item}
            selected={item.id === rid}
            onPress={() => {
              useReader.getState().set({ reciterId: item.id })
              setTimeout(onClose, 180)
            }}
          />
        )}
      />
    </Sheet>
  )
}

export const ReciterRow = memo(function ReciterRow({ r, selected, onPress }: { r: Reciter; selected: boolean; onPress: () => void }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  return (
    <PressableScale haptics="select" scaleTo={0.98} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={`${reciterName(lang, r)}, ${reciterStyle(lang, r.style)}`} style={{ height: 72, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.sm, borderRadius: radius.lg, backgroundColor: selected ? c.accent : 'transparent' }}>
      <Avatar r={r} size={46} selected={selected} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="callout" weight="bold" numberOfLines={1}>
          {reciterName(lang, r)}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Txt variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
            {reciterStyle(lang, r.style)}
            {r.note ? ` · ${reciterNote(lang, r.note)}` : ''}
          </Txt>
          {r.chapter ? (
            <View style={{ paddingHorizontal: 6, height: 18, borderRadius: radius.pill, backgroundColor: c.goldSoft, justifyContent: 'center' }}>
              <Txt variant="micro" weight="bold" tone="gold" style={{ letterSpacing: 0, fontSize: 10, lineHeight: 13 }}>
                {t({ en: 'Word sync', bn: 'শব্দ-সিঙ্ক', ar: 'تزامن الكلمات' })}
              </Txt>
            </View>
          ) : null}
        </View>
      </View>
      {selected ? <Glyph name="check" size={16} color={c.primary} weight="bold" /> : null}
    </PressableScale>
  )
})

export function Avatar({ r, size, selected }: { r: Reciter; size: number; selected?: boolean }) {
  const { c } = useTheme()
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? c.primary : c.secondary, borderWidth: 1.5, borderColor: selected ? c.gold : c.border }}>
      <Txt weight="bold" color={selected ? c.primaryForeground : c.foreground} style={{ fontSize: size * 0.34, lineHeight: size * 0.44, letterSpacing: 0.5 }}>
        {monogram(r.name).toUpperCase()}
      </Txt>
    </View>
  )
}
