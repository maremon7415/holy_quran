/** Surah "artwork": the hero gradient, girih tile and a gold 8-point star with the surah's Arabic name. */
import { memo } from 'react'
import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Circle, Polygon } from 'react-native-svg'
import { chapters } from '@shared/lib/quran/chapters'
import { GirihPattern, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius } from '@/theme/tokens'

export const GOLD = '#f6dc90'
const STAR = '50,2 63.6,17.2 84,16 82.8,36.4 98,50 82.8,63.6 84,84 63.6,82.8 50,98 36.4,82.8 16,84 17.2,63.6 2,50 17.2,36.4 16,16 36.4,17.2'

export const Artwork = memo(function Artwork({ surah, size, rounded }: { surah: number; size: number; rounded?: number }) {
  const { c } = useTheme()
  const ch = chapters[surah - 1] ?? chapters[0]
  const big = size > 120
  return (
    <View style={{ width: size, height: size, borderRadius: rounded ?? (big ? radius.xxl : radius.sm), borderCurve: 'continuous', overflow: 'hidden' }} accessible={false}>
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {big ? <GirihPattern color={GOLD} opacity={0.12} size={size / 3} /> : null}
        <Svg width={size * 0.78} height={size * 0.78} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          <Polygon points={STAR} fill="rgba(246,220,144,0.08)" stroke={GOLD} strokeOpacity={big ? 0.75 : 0.9} strokeWidth={big ? 1.2 : 3.5} />
          {big ? <Polygon points={STAR} fill="none" stroke={GOLD} strokeOpacity={0.35} strokeWidth={0.8} transform="rotate(22.5 50 50) scale(0.82) translate(11 11)" /> : null}
          {big ? <Circle cx={50} cy={50} r={30} fill="none" stroke={GOLD} strokeOpacity={0.25} strokeWidth={0.6} /> : null}
        </Svg>
        {big ? (
          <>
            <Txt script="ar" center color={GOLD} style={{ fontFamily: 'Amiri_700Bold', fontSize: size * 0.15, lineHeight: size * 0.26 }}>
              {ch.nameArabic}
            </Txt>
            <Txt variant="caption" weight="bold" color="rgba(246,220,144,0.8)" style={{ letterSpacing: 2, marginTop: -size * 0.02 }}>
              {String(ch.id).padStart(3, '0')}
            </Txt>
          </>
        ) : (
          <Txt weight="bold" color={GOLD} style={{ fontSize: size * 0.3, lineHeight: size * 0.38, fontVariant: ['tabular-nums'] }}>
            {ch.id}
          </Txt>
        )}
      </LinearGradient>
    </View>
  )
})
