/**
 * Android tabs. The iOS app uses NativeTabs (src/app/(tabs)/_layout.tsx); on Android that is a Material
 * BottomNavigationView, which hides unselected labels with 5 items and looks nothing like iOS. This builds the
 * same bar in JS with expo-router's headless tabs: a floating, rounded glass pill inset from the edges and
 * lifted above the system navigation bar, all 5 labels always visible, a sliding selection pill.
 *
 * It also owns Android's hardware / gesture back for the tabs: stack → back, other tab → Today,
 * Today → "press back again to exit" (never a silent exit on the first press).
 */
import { useEffect, useRef, useState } from 'react'
import { BackHandler, Keyboard, Platform, StyleSheet, ToastAndroid, View } from 'react-native'
import { router, usePathname } from 'expo-router'
import { Tabs, TabList, TabSlot, TabTrigger, useTabTrigger } from 'expo-router/ui'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/theme'
import { useI18n } from '@/hooks/use-i18n'
import { Glass, Glyph, Txt, type GlyphName } from '@/components/ui'
import { haptic } from '@/lib/haptics'
import { timing } from '@/theme/tokens'
import { ensureAudioEngine } from '@/features/audio/engine'
import { useHasQueue } from '@/features/audio/store'
import { MiniPlayer, miniEnter, miniExit } from '@/screens/player/mini-player'
import { TAB_BAR_HEIGHT, TAB_BAR_SIDE, tabBarBottom } from '@/hooks/use-tab-bar-inset'

type Item = { name: '(home)' | 'quran' | 'prayer' | 'journey' | 'more'; href: '/' | '/quran' | '/prayer' | '/journey' | '/more'; icon: GlyphName; label: { en: string; bn: string; ar: string } }

const ITEMS: Item[] = [
  { name: '(home)', href: '/', icon: 'tab.today', label: { en: 'Today', bn: 'আজ', ar: 'اليوم' } },
  { name: 'quran', href: '/quran', icon: 'tab.quran', label: { en: 'Quran', bn: 'কুরআন', ar: 'القرآن' } },
  { name: 'prayer', href: '/prayer', icon: 'tab.prayer', label: { en: 'Prayer', bn: 'নামাজ', ar: 'الصلاة' } },
  { name: 'journey', href: '/journey', icon: 'tab.journey', label: { en: 'Journey', bn: 'যাত্রা', ar: 'رحلتي' } },
  { name: 'more', href: '/more', icon: 'tab.more', label: { en: 'More', bn: 'আরও', ar: 'المزيد' } },
]

/** inner padding between the bar's edge and the selection pill */
const PAD = 6
/** a quick, settled spring for the pill: ~250 ms, no visible overshoot */
const PILL_SPRING = { damping: 28, stiffness: 340, mass: 0.8 }
const EXIT_WINDOW = 2000

export default function AndroidTabs() {
  useEffect(() => {
    ensureAudioEngine()
  }, [])
  return (
    <Tabs options={{ backBehavior: 'firstRoute' }} style={{ flex: 1 }}>
      <TabSlot />
      {/* registers the routes with the tab navigator; the visible bar below renders its own triggers */}
      <TabList style={styles.hidden}>
        {ITEMS.map((it) => (
          <TabTrigger key={it.name} name={it.name} href={it.href} />
        ))}
      </TabList>
      <FloatingChrome />
      <BackBehaviour />
    </Tabs>
  )
}

/** the bar and the mini player above it; both step aside while the keyboard is up */
function FloatingChrome() {
  const insets = useSafeAreaInsets()
  const keyboard = useKeyboardVisible()
  const has = useHasQueue()
  const bottom = tabBarBottom(insets.bottom)
  const hide = useSharedValue(0)
  useEffect(() => {
    hide.value = withTiming(keyboard ? 1 : 0, timing.fast)
  }, [keyboard, hide])
  const slide = useAnimatedStyle(() => ({ opacity: 1 - hide.value, transform: [{ translateY: hide.value * (TAB_BAR_HEIGHT + bottom) }] }))
  return (
    <Animated.View pointerEvents={keyboard ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, slide]}>
      {has ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: bottom + TAB_BAR_HEIGHT + 8 }}>
          <Animated.View entering={miniEnter} exiting={miniExit}>
            <MiniPlayer />
          </Animated.View>
        </View>
      ) : null}
      <FloatingBar bottom={bottom} />
    </Animated.View>
  )
}

function FloatingBar({ bottom }: { bottom: number }) {
  const { c, dark } = useTheme()
  const { t, lang } = useI18n()
  const reduced = useReducedMotion()
  const pathname = usePathname()
  const { getTrigger } = useTabTrigger({ name: '(home)' })
  const focused = Math.max(0, ITEMS.findIndex((it) => getTrigger(it.name)?.isFocused))
  // Arabic reads right-to-left: mirror the order (Today on the right). Layout itself is forced LTR below so the
  // pill maths stay physical whatever I18nManager says.
  const rtl = lang === 'ar'
  const order = rtl ? [...ITEMS].reverse() : ITEMS
  const visual = rtl ? ITEMS.length - 1 - focused : focused

  const pos = useSharedValue(visual)
  const cell = useSharedValue(0)
  useEffect(() => {
    pos.value = reduced ? withTiming(visual, { duration: 0 }) : withSpring(visual, PILL_SPRING)
  }, [visual, reduced, pos])
  const pill = useAnimatedStyle(() => ({ width: cell.value, opacity: cell.value > 0 ? 1 : 0, transform: [{ translateX: pos.value * cell.value }] }))

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: TAB_BAR_SIDE, right: TAB_BAR_SIDE, bottom, alignItems: 'center' }}>
      <Glass style={{ width: '100%', maxWidth: 520, height: TAB_BAR_HEIGHT, borderRadius: TAB_BAR_HEIGHT / 2, padding: PAD, direction: 'ltr', elevation: 8 }}>
        <View style={{ flex: 1, flexDirection: 'row' }} onLayout={(e) => cell.set(e.nativeEvent.layout.width / ITEMS.length)}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: (TAB_BAR_HEIGHT - PAD * 2) / 2, backgroundColor: dark ? c.secondary : c.accent }, pill]} />
          {order.map((it) => {
            const on = getTrigger(it.name)?.isFocused ?? false
            const tint = on ? c.primary : c.mutedForeground
            const label = t(it.label)
            return (
              <TabTrigger
                key={it.name}
                name={it.name}
                onPress={() => {
                  haptic.select()
                  // re-tapping the active tab returns its stack to the first screen (as on iOS)
                  if (on && pathname !== it.href) router.navigate(it.href as never)
                }}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: on }}
                style={styles.trigger}>
                <Glyph name={it.icon} size={23} color={tint} />
                <Txt variant="micro" weight={on ? 'bold' : 'semi'} color={tint} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontSize: 11, letterSpacing: lang === 'en' ? 0.1 : 0, marginTop: 1 }}>
                  {label}
                </Txt>
              </TabTrigger>
            )
          })}
        </View>
      </Glass>
    </View>
  )
}

/**
 * Hardware / gesture back while the tabs are mounted. The navigator handles real history first (a pushed screen
 * in any stack, a modal, then another tab → Today via backBehavior 'firstRoute'). Only when nothing can go back:
 * a stray screen with no history (cold deep link) goes Today, and Today asks for a second press to exit.
 */
function BackBehaviour() {
  const { t } = useI18n()
  const pathname = usePathname()
  const state = useRef({ pathname, t, last: 0 })
  useEffect(() => {
    state.current.pathname = pathname
    state.current.t = t
  }, [pathname, t])
  useEffect(() => {
    if (Platform.OS !== 'android') return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false
      const s = state.current
      if (s.pathname !== '/') {
        router.replace('/')
        return true
      }
      const now = Date.now()
      if (now - s.last < EXIT_WINDOW) return false
      s.last = now
      ToastAndroid.show(s.t({ en: 'Press back again to exit', bn: 'বের হতে আবার ব্যাক চাপুন', ar: 'اضغط رجوع مرة أخرى للخروج' }), ToastAndroid.SHORT)
      return true
    })
    return () => sub.remove()
  }, [])
  return null
}

function useKeyboardVisible() {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setShown(true))
    const b = Keyboard.addListener('keyboardDidHide', () => setShown(false))
    return () => {
      a.remove()
      b.remove()
    }
  }, [])
  return shown
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
  trigger: { flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 },
})
