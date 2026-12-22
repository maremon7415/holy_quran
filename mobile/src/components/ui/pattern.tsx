import { memo } from 'react'
import { StyleSheet } from 'react-native'
import Svg, { Defs, Pattern as SvgPattern, Path, Circle, Rect, G } from 'react-native-svg'

/** The girih tile from noorquran.io (public/patterns/girih.svg) as a repeating background. */
export const GirihPattern = memo(function GirihPattern({ color = '#ffffff', opacity = 0.08, size = 120 }: { color?: string; opacity?: number; size?: number }) {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <SvgPattern id="girih" patternUnits="userSpaceOnUse" width={size} height={size} viewBox="0 0 120 120">
          <G stroke={color} strokeWidth={1.2} fill="none" opacity={opacity}>
            <Path d="M60 18 72 48 102 60 72 72 60 102 48 72 18 60 48 48Z" />
            <Path d="M30.3 30.3 60 42.6 89.7 30.3 77.4 60 89.7 89.7 60 77.4 30.3 89.7 42.6 60Z" />
            <Circle cx={60} cy={60} r={10} />
            <Path d="M0 0 18 0 30.3 30.3 0 18ZM120 0 102 0 89.7 30.3 120 18ZM0 120 18 120 30.3 89.7 0 102ZM120 120 102 120 89.7 89.7 120 102Z" />
            <Path d="M60 0V18M60 102V120M0 60H18M102 60H120" />
          </G>
        </SvgPattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#girih)" />
    </Svg>
  )
})
