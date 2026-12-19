import { View, type ViewProps } from 'react-native'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { PressableScale, type PressableScaleProps } from './pressable-scale'

type Variant = 'plain' | 'soft' | 'accent' | 'gold' | 'outline'

function useCardStyle(variant: Variant, pad: number) {
  const t = useTheme()
  const { c } = t
  const bg = { plain: c.card, soft: c.secondary, accent: c.accent, gold: c.goldSoft, outline: 'transparent' }[variant]
  return [
    {
      backgroundColor: bg,
      borderRadius: radius.xl,
      padding: pad,
      borderWidth: variant === 'plain' || variant === 'outline' ? 1 : 0,
      borderColor: c.border,
      borderCurve: 'continuous' as const,
    },
    variant === 'plain' ? t.shadow(1) : null,
  ]
}

export function Card({ variant = 'plain', pad = space.lg, style, ...rest }: ViewProps & { variant?: Variant; pad?: number }) {
  const s = useCardStyle(variant, pad)
  return <View {...rest} style={[...s, style]} />
}

/** a Card that is one big button */
export function PressCard({ variant = 'plain', pad = space.lg, style, ...rest }: PressableScaleProps & { variant?: Variant; pad?: number }) {
  const s = useCardStyle(variant, pad)
  return <PressableScale scaleTo={0.98} {...rest} style={[...s, style]} />
}
