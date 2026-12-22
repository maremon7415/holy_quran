/**
 * iOS Live Activity: countdown to the next prayer on the Lock Screen and in the Dynamic Island
 * (compact, minimal, expanded). The timer and the progress bar are SwiftUI timers — they run without
 * updates; when the prayer time passes the activity goes stale (staleDate = prayer time) and switches
 * to "It's time for Asr" by itself, until the app (or the background refresh) ends it.
 *
 * Registered at runtime with createLiveActivity — it has no app.json `widgets[]` entry by design.
 * Isolated widget runtime: no hooks, nothing from module scope.
 */
import { HStack, ProgressView, Rectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui'
import {
  activityBackgroundTint,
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
  textCase,
  tint,
} from '@expo/ui/swift-ui/modifiers'
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets'
import type { CountdownProps } from '@/features/native/model'

const PrayerCountdown = (props: CountdownProps, env: LiveActivityEnvironment) => {
  'widget'
  const dim = !!env.isLuminanceReduced
  const gold = dim ? '#d9c48f' : props.gold
  const white = dim ? '#d8d8d8' : '#ffffff'
  const muted = '#b9c9c2'
  const done = !!env.isStale || Date.now() >= props.at
  const en = props.lang === 'en'
  const target = new Date(props.at)

  const star = (size: number) => (
    <ZStack modifiers={[frame({ width: size * 1.42, height: size * 1.42 })]}>
      <Rectangle modifiers={[frame({ width: size, height: size }), foregroundStyle(gold)]} />
      <Rectangle modifiers={[frame({ width: size, height: size }), rotationEffect(45), foregroundStyle(gold)]} />
    </ZStack>
  )
  const eyebrow = (s: string) => <Text modifiers={[font({ size: 11, weight: 'bold' }), kerning(en ? 1.1 : 0), ...(en ? [textCase('uppercase')] : []), foregroundStyle(gold), lineLimit(1)]}>{s}</Text>
  const timer = (size: number, width?: number) =>
    done ? (
      <Text modifiers={[font({ size, weight: 'bold', design: 'rounded' }), foregroundStyle(gold), lineLimit(1), minimumScaleFactor(0.5), ...(width ? [frame({ width })] : [])]}>{(props.time.split(' ').find((p) => p.includes(':')) ?? props.time)}</Text>
    ) : (
      <Text
        timerInterval={{ lower: new Date(props.from), upper: target }}
        countsDown
        modifiers={[font({ size, weight: 'semibold', design: 'rounded' }), monospacedDigit(), foregroundStyle(gold), lineLimit(1), multilineTextAlignment('trailing'), ...(width ? [frame({ width })] : [])]}
      />
    )
  const bar = () =>
    done ? null : (
      <ProgressView timerInterval={{ lower: new Date(props.from), upper: target }} countsDown={false} modifiers={[progressViewStyle('linear'), labelsHidden(), tint(gold)]} />
    )
  const heading = done ? `${props.t.now} · ${props.name}` : props.name

  return {
    banner: (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 16 }), activityBackgroundTint(props.green)]}>
        <HStack spacing={12}>
          {star(10)}
          <VStack alignment="leading" spacing={1}>
            {eyebrow(done ? props.t.now : props.t.next)}
            <HStack spacing={6}>
              <Text modifiers={[font({ size: 22, weight: 'bold', design: 'serif' }), foregroundStyle(white), lineLimit(1), minimumScaleFactor(0.7)]}>{props.name}</Text>
              {props.lang !== 'ar' ? <Text modifiers={[font({ size: 15 }), foregroundStyle(muted), lineLimit(1)]}>{props.nameAr}</Text> : null}
            </HStack>
          </VStack>
          <Spacer />
          <VStack alignment="trailing" spacing={1}>
            {timer(30)}
            <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(muted), lineLimit(1)]}>{props.city ? `${props.time} · ${props.city}` : props.time}</Text>
          </VStack>
        </HStack>
        {bar()}
      </VStack>
    ),
    compactLeading: (
      <HStack spacing={4}>
        {star(6)}
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(white), lineLimit(1)]}>{props.name}</Text>
      </HStack>
    ),
    compactTrailing: timer(14, 46),
    minimal: star(7),
    expandedLeading: (
      <VStack alignment="leading" spacing={2} modifiers={[padding({ leading: 6, top: 4 })]}>
        <HStack spacing={5}>
          {star(7)}
          {eyebrow(done ? props.t.now : props.t.next)}
        </HStack>
        <Text modifiers={[font({ size: 24, weight: 'bold', design: 'serif' }), foregroundStyle(white), lineLimit(1), minimumScaleFactor(0.6)]}>{props.name}</Text>
      </VStack>
    ),
    expandedTrailing: <VStack alignment="trailing" modifiers={[padding({ trailing: 6, top: 4 })]}>{timer(28)}</VStack>,
    expandedBottom: (
      <VStack spacing={6} modifiers={[padding({ horizontal: 6, bottom: 4 })]}>
        {bar()}
        <HStack>
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(white), lineLimit(1)]}>{done ? heading : props.time}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12 }), foregroundStyle(muted), lineLimit(1)]}>{props.city}</Text>
        </HStack>
      </VStack>
    ),
  }
}

export default createLiveActivity<CountdownProps>('PrayerCountdown', PrayerCountdown)
