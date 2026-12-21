import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useTheme } from '@/theme/theme'

/** The mihrab arch that marks the guide, as on the website (components/guide/arch.tsx). `onHero` = over the green gradient. */
export function Arch({ width, children, onHero, style }: { width: number; children: ReactNode; onHero?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const gold = onHero ? '#f6dc90' : c.gold
  const height = Math.round(width * 1.24)
  return (
    <View style={[{ width, height, alignItems: 'center', justifyContent: 'center', paddingTop: width * 0.12 }, style]}>
      <Svg width={width} height={height} viewBox="0 0 100 124" style={StyleSheet.absoluteFill}>
        <Path d="M2 122V56C2 30 24 22 50 2c26 20 48 28 48 54v66Z" fill={onHero ? '#ffffff' : c.accent} fillOpacity={onHero ? 0.12 : 1} stroke={gold} strokeOpacity={0.55} strokeWidth={2} />
        <Path d="M9 122V59C9 37 28 29 50 12c22 17 41 25 41 47v63" fill="none" stroke={gold} strokeOpacity={0.28} strokeWidth={1.5} />
      </Svg>
      {children}
    </View>
  )
}
