/**
 * iOS "Next prayer" widget (WidgetKit via expo-widgets). Home Screen: small + medium. Lock Screen:
 * circular, rectangular, inline. The countdown and the progress bar are live SwiftUI timers, so they
 * tick every second with no app running; the timeline (built by features/native/model.ts) swaps the
 * picture at every prayer, 30 min before each one (gold "starting soon"), and at midnight.
 *
 * The function below runs in the widget extension's isolated runtime: no hooks, no imports at runtime,
 * nothing from module scope — every value comes from props/environment, and every helper lives inside.
 */
import { AccessoryWidgetBackground, HStack, ProgressView, Rectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui'
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  kerning,
  labelsHidden,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  padding,
  progressViewStyle,
  rotationEffect,
  shapes,
  textCase,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers'
import { createWidget, type WidgetEnvironment } from 'expo-widgets'
import type { PrayerWidgetProps } from '@/features/native/model'

const NextPrayerWidget = (props: PrayerWidgetProps, env: WidgetEnvironment) => {
  'widget'
  if (!props?.colors) {
    // no data yet (before the app has ever written a timeline): simple fallback, everything inline
    return (
      <VStack spacing={4} modifiers={[containerBackground('#0c6149', 'widget'), widgetURL('noorquran://'), frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'center' })]}>
        <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle('#ffffff'), lineLimit(2), multilineTextAlignment('center')]}>Open Noor Quran</Text>
      </VStack>
    )
  }
  const fam = env.widgetFamily ?? 'systemSmall'
  const pal = env.colorScheme === 'dark' ? props.colors.dark : props.colors.light
  const tinted = env.widgetRenderingMode === 'accented' || env.widgetRenderingMode === 'vibrant'
  const fg = tinted ? 'primary' : pal.heroFg
  const muted = tinted ? 'secondary' : pal.heroMuted
  const gold = tinted ? 'primary' : pal.heroGold
  const next = props.next
  const en = props.lang === 'en'

  // the app's 8-point star (two squares, one turned 45°)
  const star = (size: number, color: string) => (
    <ZStack modifiers={[frame({ width: size * 1.42, height: size * 1.42 })]}>
      <Rectangle modifiers={[frame({ width: size, height: size }), foregroundStyle(color)]} />
      <Rectangle modifiers={[frame({ width: size, height: size }), rotationEffect(45), foregroundStyle(color)]} />
    </ZStack>
  )
  const eyebrow = (s: string, color: string) => (
    <Text modifiers={[font({ size: 10.5, weight: 'bold' }), kerning(en ? 1.1 : 0), en ? textCase('uppercase') : kerning(0), foregroundStyle(color), lineLimit(1)]}>{s}</Text>
  )
  const timer = (size: number, color: string) =>
    next ? (
      <Text date={new Date(next.at)} dateStyle="timer" modifiers={[font({ size, weight: 'semibold', design: 'rounded' }), monospacedDigit(), foregroundStyle(color), lineLimit(1), minimumScaleFactor(0.6)]} />
    ) : null
  const bar = () =>
    next && props.prev ? (
      <ProgressView timerInterval={{ lower: new Date(props.prev.at), upper: new Date(next.at) }} countsDown={false} modifiers={[progressViewStyle('linear'), labelsHidden(), tint(gold)]} />
    ) : null
  const bgStyle = containerBackground(
    tinted ? { type: 'hierarchical', style: 'quaternary' } : { type: 'linearGradient', colors: pal.hero, startPoint: { x: 0, y: 0 }, endPoint: { x: 0.6, y: 1 } },
    'widget',
  )

  // ── Lock Screen ──
  if (fam === 'accessoryInline') {
    return <Text modifiers={[widgetURL(props.url)]}>{next ? `${next.name} · ${next.time}` : props.t.noLocation}</Text>
  }
  if (fam === 'accessoryCircular') {
    return (
      <ZStack modifiers={[widgetURL(props.url)]}>
        <AccessoryWidgetBackground />
        <VStack spacing={0}>
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.6)]}>{next ? next.name : '—'}</Text>
          <Text modifiers={[font({ size: 15, weight: 'bold', design: 'rounded' }), lineLimit(1), minimumScaleFactor(0.5)]}>{next ? (next.time.split(' ').find((p) => p.includes(':')) ?? next.time) : ''}</Text>
        </VStack>
      </ZStack>
    )
  }
  if (fam === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL(props.url), frame({ maxWidth: 10000, alignment: 'leading' })]}>
        <HStack spacing={5}>
          {star(7, 'primary')}
          <Text modifiers={[font({ size: 15, weight: 'bold' }), lineLimit(1)]}>{next ? next.name : props.t.noLocation}</Text>
          <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle('secondary'), lineLimit(1)]}>{next ? next.time : ''}</Text>
        </HStack>
        {next ? timer(17, 'primary') : <Text modifiers={[font({ size: 12 }), lineLimit(2)]}>{props.t.noLocationHint}</Text>}
        {bar()}
      </VStack>
    )
  }

  // ── Home Screen ──
  if (props.state !== 'ok' || !next) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={[bgStyle, widgetURL(props.url), frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' })]}>
        {star(14, gold)}
        <Spacer />
        <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(fg), lineLimit(2)]}>{props.state === 'noLocation' ? props.t.noLocation : props.t.title}</Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(muted), lineLimit(3)]}>{props.state === 'noLocation' ? props.t.noLocationHint : props.t.stale}</Text>
      </VStack>
    )
  }

  const hero = (
    <VStack alignment="leading" spacing={2} modifiers={[frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'topLeading' })]}>
      <HStack spacing={5}>
        {star(8, gold)}
        {eyebrow(props.soon ? props.t.soon : props.t.next, gold)}
      </HStack>
      <Spacer minLength={2} />
      <Text modifiers={[font({ size: fam === 'systemSmall' ? 26 : 28, weight: 'bold', design: 'serif' }), foregroundStyle(fg), lineLimit(1), minimumScaleFactor(0.6)]}>{next.name}</Text>
      <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(muted), lineLimit(1)]}>{next.time}</Text>
      <Spacer minLength={4} />
      {timer(20, gold)}
      {bar()}
      <Text modifiers={[font({ size: 10.5, weight: 'medium' }), foregroundStyle(muted), lineLimit(1), minimumScaleFactor(0.7), padding({ top: 3 })]}>{props.city ? `${props.city} · ${props.hijri}` : props.hijri}</Text>
    </VStack>
  )

  if (fam === 'systemSmall') {
    return <ZStack modifiers={[bgStyle, widgetURL(props.url)]}>{hero}</ZStack>
  }

  // systemMedium (and anything larger): hero on the leading side, today's five prayers on the trailing side
  return (
    <HStack spacing={14} modifiers={[bgStyle, widgetURL(props.url)]}>
      {hero}
      <VStack alignment="leading" spacing={5} modifiers={[frame({ width: 128 })]}>
        <Text modifiers={[font({ size: 10.5, weight: 'semibold' }), foregroundStyle(muted), lineLimit(1), minimumScaleFactor(0.7)]}>{props.date}</Text>
        {props.row.map((r) => (
          <HStack key={r.key} spacing={6} modifiers={[padding({ horizontal: 7, vertical: 2.5 }), ...(r.isNext ? [background(tinted ? { type: 'hierarchical', style: 'quaternary' } : pal.heroTrack, shapes.capsule())] : [])]}>
            <Text modifiers={[font({ size: 13, weight: r.isNext ? 'bold' : 'medium' }), foregroundStyle(r.isNext ? gold : r.past ? muted : fg), lineLimit(1)]}>{r.name}</Text>
            <Spacer />
            <Text modifiers={[font({ size: 13, weight: r.isNext ? 'bold' : 'regular', design: 'rounded' }), monospacedDigit(), foregroundStyle(r.isNext ? gold : r.past ? muted : fg), lineLimit(1), minimumScaleFactor(0.7)]}>{r.time}</Text>
          </HStack>
        ))}
      </VStack>
    </HStack>
  )
}

export default createWidget<PrayerWidgetProps>('NextPrayer', NextPrayerWidget, { empty: true } as never)
