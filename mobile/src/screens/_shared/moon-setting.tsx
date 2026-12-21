import { View } from 'react-native'
import { MOON_SETTINGS } from '@shared/lib/places/moon'
import { MOON, moonSettingText } from '@shared/lib/places/moon-text'
import { setMoonSetting, useMoonSetting, useMoonShift } from '@shared/lib/stores/moon'
import { Chip, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { space } from '@/theme/tokens'

/** The Hijri-date setting: one control and one stored value, shown on the Prayer settings, Ramadan and worship screens. */
export function MoonSettingControl({ title = true }: { title?: boolean }) {
  const { t } = useI18n()
  const setting = useMoonSetting()
  const shift = useMoonShift()
  return (
    <View style={{ gap: space.md }}>
      {title ? (
        <Txt variant="caption" weight="semi" tone="muted">
          {t(MOON.title)}
        </Txt>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {MOON_SETTINGS.map((s) => (
          <Chip key={s} selected={setting === s} label={s === 'auto' && setting === 'auto' ? `${t(moonSettingText(s))} · ${t(moonSettingText(shift))}` : t(moonSettingText(s))} onPress={() => setMoonSetting(s)} style={{ height: 40 }} />
        ))}
      </View>
      <Txt variant="caption" tone="muted" style={{ lineHeight: 20 }}>
        {t(MOON.note)}
      </Txt>
    </View>
  )
}
