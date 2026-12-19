import { memo } from 'react'
import { View } from 'react-native'
import Svg, { Polygon } from 'react-native-svg'
import { useTheme } from '@/theme/theme'
import { Txt } from './ui/text'

/** 8-point star with a number — the surah/juz marker used across the app (same motif as the logo). */
export const StarBadge = memo(function StarBadge({ label, size = 40, active }: { label: string; size?: number; active?: boolean }) {
  const { c } = useTheme()
  const pts = '50,2 63.6,17.2 84,16 82.8,36.4 98,50 82.8,63.6 84,84 63.6,82.8 50,98 36.4,82.8 16,84 17.2,63.6 2,50 17.2,36.4 16,16 36.4,17.2'
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Polygon points={pts} fill={active ? c.primary : c.accent} stroke={active ? c.primary : c.gold} strokeOpacity={active ? 1 : 0.35} strokeWidth={3} />
      </Svg>
      <Txt variant={label.length > 2 ? 'micro' : 'caption'} weight="bold" color={active ? c.primaryForeground : c.accentForeground} style={{ fontVariant: ['tabular-nums'] }}>
        {label}
      </Txt>
    </View>
  )
})
