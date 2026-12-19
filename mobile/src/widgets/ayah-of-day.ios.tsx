/**
 * iOS "Ayah of the day" widget — medium + large. The same curated ayah as the Home screen, Arabic with
 * the translation in the app language; tapping opens the reader at that ayah. The timeline carries the
 * next three days (one entry per local midnight), so it rolls over correctly without the app.
 *
 * Isolated widget runtime: no hooks, nothing from module scope — see next-prayer.ios.tsx.
 */
import { HStack, Rectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui'
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  kerning,
  lineLimit,
  lineSpacing,
  minimumScaleFactor,
  multilineTextAlignment,
  rotationEffect,
  textCase,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers'
import { createWidget, type WidgetEnvironment } from 'expo-widgets'
import type { AyahWidgetProps } from '@/features/native/model'

const AyahOfDayWidget = (props: AyahWidgetProps, env: WidgetEnvironment) => {
  'widget'
  if (!props?.colors) {
    // no data yet (before the app has ever written a timeline): simple fallback, everything inline
    return (
      <VStack spacing={4} modifiers={[containerBackground('#0c6149', 'widget'), widgetURL('noorquran://'), frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'center' })]}>
        <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle('#ffffff'), lineLimit(2), multilineTextAlignment('center')]}>Open Noor Quran</Text>
      </VStack>
    )
  }
  const large = env.widgetFamily === 'systemLarge' || env.widgetFamily === 'systemExtraLarge'
  const pal = env.colorScheme === 'dark' ? props.colors.dark : props.colors.light
  const tinted = env.widgetRenderingMode === 'accented' || env.widgetRenderingMode === 'vibrant'
  const gold = tinted ? 'primary' : pal.gold
  const fg = tinted ? 'primary' : pal.fg
  const arabic = tinted ? 'primary' : pal.arabic
  const muted = tinted ? 'secondary' : pal.muted
  const en = props.lang === 'en'

  const star = (size: number, color: string) => (
    <ZStack modifiers={[frame({ width: size * 1.42, height: size * 1.42 })]}>
      <Rectangle modifiers={[frame({ width: size, height: size }), foregroundStyle(color)]} />
      <Rectangle modifiers={[frame({ width: size, height: size }), rotationEffect(45), foregroundStyle(color)]} />
    </ZStack>
  )

  const bg = containerBackground(
    tinted
      ? { type: 'hierarchical', style: 'quaternary' }
      : { type: 'linearGradient', colors: [pal.card, pal.card, pal.goldSoft], startPoint: { x: 0.5, y: 0 }, endPoint: { x: 0.5, y: 1.6 } },
    'widget',
  )

  return (
    <VStack alignment="leading" spacing={large ? 10 : 6} modifiers={[bg, widgetURL(props.url), frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' })]}>
      <HStack spacing={6}>
        {star(7, gold)}
        <Text modifiers={[font({ size: 10.5, weight: 'bold' }), kerning(en ? 1.1 : 0), ...(en ? [textCase('uppercase')] : []), foregroundStyle(gold), lineLimit(1)]}>{props.title}</Text>
        <Spacer />
        {props.famous ? <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(muted), lineLimit(1), minimumScaleFactor(0.7)]}>{props.famous}</Text> : null}
      </HStack>
      <Spacer minLength={0} />
      <Text
        modifiers={[
          font({ size: large ? 26 : 20, weight: 'medium' }),
          foregroundStyle(arabic),
          multilineTextAlignment('trailing'),
          lineSpacing(large ? 8 : 4),
          lineLimit(large ? 6 : 2),
          minimumScaleFactor(0.55),
          frame({ maxWidth: 10000, alignment: 'trailing' }),
        ]}>
        {props.state === 'ok' ? props.ar : '…'}
      </Text>
      <Text modifiers={[font({ size: large ? 15 : 12.5 }), foregroundStyle(fg), lineSpacing(large ? 3 : 1), lineLimit(large ? 7 : 2), minimumScaleFactor(0.8), multilineTextAlignment(props.rtl ? 'trailing' : 'leading')]}>{props.translation}</Text>
      <Spacer minLength={0} />
      <HStack spacing={6}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(gold), lineLimit(1)]}>{props.ref}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(gold), lineLimit(1)]}>{props.surahAr}</Text>
      </HStack>
    </VStack>
  )
}

export default createWidget<AyahWidgetProps>('AyahOfDay', AyahOfDayWidget, { empty: true } as never)
