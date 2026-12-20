import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { PressableScale, type PressableScaleProps } from './pressable-scale'
import { Txt } from './text'

export function Chip({ label, selected, style, ...rest }: PressableScaleProps & { label: string; selected?: boolean }) {
  const { c } = useTheme()
  return (
    <PressableScale
      haptics="select"
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      hitSlop={{ top: 5, bottom: 5, left: 2, right: 2 }}
      {...rest}
      style={[{ paddingHorizontal: space.md + 2, height: 34, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: selected ? c.primary : c.secondary, borderWidth: 1, borderColor: selected ? c.primary : c.border }, style]}>
      <Txt variant="caption" weight="semi" color={selected ? c.primaryForeground : c.foreground}>
        {label}
      </Txt>
    </PressableScale>
  )
}
