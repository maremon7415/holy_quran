import NativeSegmentedControl from '@expo/ui/community/segmented-control'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'

/**
 * iOS: the real SwiftUI segmented Picker (@expo/ui), which is a Liquid Glass control with a draggable, morphing
 * thumb on iOS 26 and the classic material on older systems. Same API as the custom control used elsewhere.
 */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const { dark } = useTheme()
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <NativeSegmentedControl
      values={options.map((o) => o.label)}
      selectedIndex={idx}
      appearance={dark ? 'dark' : 'light'}
      onValueChange={(label) => {
        const o = options.find((x) => x.label === label)
        if (o && o.value !== value) {
          haptic.select()
          onChange(o.value)
        }
      }}
      style={{ width: '100%' }}
    />
  )
}
