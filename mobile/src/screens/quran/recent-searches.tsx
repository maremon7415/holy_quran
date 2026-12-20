import { ScrollView, View } from 'react-native'
import { useI18n } from '@/hooks/use-i18n'
import { gutter, space } from '@/theme/tokens'
import { Chip, PressableScale, Txt } from '@/components/ui'
import { useSearchHistory } from '@/stores/search-history'

/** Recent Quran searches (this device only), shown above the surah list while the search bar is empty. */
export function RecentSearches({ onPick }: { onPick: (q: string) => void }) {
  const { t } = useI18n()
  const recent = useSearchHistory((s) => s.recent)
  const clear = useSearchHistory((s) => s.clear)
  if (!recent.length) return null
  return (
    <View style={{ paddingTop: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter, paddingBottom: space.xs }}>
        <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase' }}>
          {t({ en: 'Recent searches', bn: 'সাম্প্রতিক অনুসন্ধান', ar: 'عمليات البحث الأخيرة' })}
        </Txt>
        <PressableScale haptics={false} onPress={clear} accessibilityLabel={t({ en: 'Clear recent searches', bn: 'সাম্প্রতিক অনুসন্ধান মুছুন', ar: 'مسح عمليات البحث الأخيرة' })} hitSlop={8}>
          <Txt variant="micro" weight="bold" tone="primary">
            {t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })}
          </Txt>
        </PressableScale>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, gap: space.xs + 2 }} keyboardShouldPersistTaps="handled">
        {recent.map((r) => (
          <Chip key={r} label={r} onPress={() => onPick(r)} />
        ))}
      </ScrollView>
    </View>
  )
}
