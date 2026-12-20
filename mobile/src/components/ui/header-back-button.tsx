import { router } from 'expo-router'
import { Platform, View } from 'react-native'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { Glass, liquidGlass } from './glass'
import { Glyph } from './glyph'
import { PressableScale } from './pressable-scale'

const SIZE = 38

/**
 * Explicit back button for a stack header. Needed where the native header has none (the first screen of a nested
 * stack that was pushed from elsewhere). iOS 26: the bar already wraps header items in Liquid Glass, so only the
 * chevron is drawn. Elsewhere: a round glass / tonal disc.
 */
export function HeaderBackButton() {
  const { c } = useTheme()
  const { t, rtl } = useI18n()
  const icon = Platform.OS === 'android' ? (rtl ? 'arrow.right' : 'arrow.left') : rtl ? 'chevron.right' : 'chevron.left'
  const glyph = <Glyph name={icon} size={17} color={c.foreground} weight="semibold" />
  return (
    <PressableScale accessibilityLabel={t({ en: 'Back', bn: 'ফিরে যান', ar: 'رجوع' })} accessibilityRole="button" haptics="tap" hitSlop={8} scaleTo={0.92} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2 }}>
      {liquidGlass ? (
        <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>{glyph}</View>
      ) : (
        <Glass interactive pointerEvents="none" style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' }}>
          {glyph}
        </Glass>
      )}
    </PressableScale>
  )
}
