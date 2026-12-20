/**
 * Bottom sheet used by the reader & player (ayah actions, reader settings, word-by-word, reciter,
 * speed, sleep timer). Rendered in a transparent Modal so it covers the native tab bar too.
 * Springs in from its own height on the UI thread, drags 1:1 under the finger from the grabber /
 * header (rubber-band upwards), and dismisses on a flick or past 30 % of its height.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native'
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space, spring, timing } from '@/theme/tokens'
import { haptic } from '@/lib/haptics'
import { ToastHost } from '@/features/audio/toast'

export interface SheetProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  /** right side of the header */
  accessory?: ReactNode
  children: ReactNode
  /** max height as a fraction of the window (default 0.86) */
  max?: number
  /** fixed height fraction (for scrolling content) */
  height?: number
  /** lift the sheet above the keyboard (sheets with a text input) */
  keyboardAware?: boolean
}

export function Sheet({ open, onClose, title, subtitle, accessory, children, max = 0.86, height, keyboardAware }: SheetProps) {
  const [mounted, setMounted] = useState(open)
  // mount as soon as it opens (state derived during render, not in an effect); unmount after the exit animation
  if (open && !mounted) setMounted(true)
  if (!mounted && !open) return null
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SheetBody open={open} onClose={onClose} onGone={() => setMounted(false)} title={title} subtitle={subtitle} accessory={accessory} max={max} height={height} keyboardAware={keyboardAware}>
          {children}
        </SheetBody>
      </GestureHandlerRootView>
    </Modal>
  )
}

function SheetBody({ open, onClose, onGone, title, subtitle, accessory, children, max, height, keyboardAware }: Omit<SheetProps, 'max'> & { max: number; onGone: () => void }) {
  const { c, dark, shadow } = useTheme()
  const insets = useSafeAreaInsets()
  const { height: winH } = useWindowDimensions()
  const reduced = useReducedMotion()
  const h = useSharedValue(winH) // measured sheet height
  const y = useSharedValue(winH) // translateY (0 = fully open)
  const shown = useSharedValue(0) // backdrop 0..1
  const [measured, setMeasured] = useState(false)

  useEffect(() => {
    if (!measured) return
    if (open) {
      shown.value = withTiming(1, timing.base)
      y.value = reduced ? withTiming(0, timing.fast) : withSpring(0, spring.soft)
    } else {
      shown.value = withTiming(0, timing.fast)
      const done = (fin?: boolean) => {
        'worklet'
        if (fin) scheduleOnRN(onGone)
      }
      y.value = reduced ? withTiming(h.value, timing.fast, done) : withSpring(h.value + 40, { ...spring.snappy, overshootClamping: true }, done)
    }
  }, [open, measured, reduced, y, h, shown, onGone])

  const onLayout = (e: LayoutChangeEvent) => {
    const next = e.nativeEvent.layout.height
    h.set(next)
    if (!measured) {
      y.set(next + 40)
      setMeasured(true)
    }
  }

  const pan = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onChange((e) => {
      const next = y.value + e.changeY
      // rubber-band above the resting position
      y.set(next < 0 ? next * 0.35 : next)
    })
    .onEnd((e) => {
      if (e.velocityY > 700 || y.value > h.value * 0.3) {
        scheduleOnRN(haptic.tap)
        scheduleOnRN(onClose)
      } else {
        y.set(withSpring(0, { ...spring.soft, velocity: e.velocityY }))
      }
    })

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: Math.max(-24, y.value) }] }))
  const backdrop = useAnimatedStyle(() => ({
    opacity: shown.value * interpolate(y.value, [0, Math.max(1, h.value)], [1, 0.2], Extrapolation.CLAMP),
  }))

  return (
    <KeyboardAvoidingView enabled={!!keyboardAware} behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: dark ? 'rgba(0,0,0,0.6)' : 'rgba(10,20,16,0.38)' }, backdrop]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View
        onLayout={onLayout}
        accessibilityViewIsModal
        style={[
          {
            maxHeight: winH * max,
            height: height ? winH * height : undefined,
            backgroundColor: c.popover,
            borderTopLeftRadius: radius.xxl,
            borderTopRightRadius: radius.xxl,
            borderCurve: 'continuous',
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: c.border,
            paddingBottom: Math.max(insets.bottom, space.lg),
            opacity: measured ? 1 : 0,
          },
          shadow(3),
          sheetStyle,
        ]}>
        {/* extra paint below the sheet so the rubber-band never shows a gap */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: -60, height: 60, backgroundColor: c.popover }} />
        <GestureDetector gesture={pan}>
          <View style={{ paddingTop: space.sm, paddingBottom: title ? space.sm : space.xs }}>
            <View style={{ alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: c.border, marginBottom: space.sm }} />
            {title ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, gap: space.md }}>
                <View style={{ flex: 1 }}>
                  <Txt variant="heading" script="display" weight="bold" accessibilityRole="header" numberOfLines={1}>
                    {title}
                  </Txt>
                  {subtitle ? (
                    <Txt variant="caption" tone="muted" numberOfLines={1}>
                      {subtitle}
                    </Txt>
                  ) : null}
                </View>
                {accessory}
              </View>
            ) : null}
          </View>
        </GestureDetector>
        <View style={{ flexShrink: 1, flexGrow: height ? 1 : 0 }}>{children}</View>
      </Animated.View>
      {Platform.OS !== 'web' ? <ToastHost /> : null}
    </KeyboardAvoidingView>
  )
}
