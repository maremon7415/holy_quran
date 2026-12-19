import { View, type ViewProps } from 'react-native'
import { gutter, space } from '@/theme/tokens'
import { PressableScale } from './pressable-scale'
import { Txt } from './text'
import { Glyph } from './glyph'
import { useTheme } from '@/theme/theme'

export function SectionHeader({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: ViewProps['style'] }) {
  const { c } = useTheme()
  return (
    <View accessibilityRole="header" style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter, marginTop: space.xxl, marginBottom: space.md }, style]}>
      <Txt variant="heading" script="display" weight="semi">
        {title}
      </Txt>
      {action ? (
        <PressableScale onPress={onAction} haptics="select" hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Txt variant="caption" weight="bold" tone="primary">
            {action}
          </Txt>
          <Glyph name="chevron.right" size={12} color={c.primary} weight="bold" />
        </PressableScale>
      ) : null}
    </View>
  )
}
