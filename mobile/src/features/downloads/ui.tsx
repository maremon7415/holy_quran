/**
 * Download indicator for one surah (Listen rows, player sheet) and the shared error toasts.
 * States: download arrow → progress ring (tap = cancel) → check (tap = remove, with confirm).
 */
import { useEffect } from 'react'
import { Alert, Platform, View } from 'react-native'
import { router } from 'expo-router'
import Svg, { Circle } from 'react-native-svg'
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { Glyph, PressableScale } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { toast } from '@/features/audio/toast'
import { surahName } from '@/features/reader/format'
import { canDownload, cancelDownload, downloadSurah, onDownloadError, removeDownload, type DownloadError } from './manager'
import { useDownloadStatus } from './store'
import { parseDlKey } from './model'

const ACircle = Animated.createAnimatedComponent(Circle)

function Ring({ size, progress, color, track }: { size: number; progress: number | null; color: string; track: string }) {
  const reduced = useReducedMotion()
  const stroke = 2.5
  const r = (size - stroke) / 2
  const C = 2 * Math.PI * r
  const p = useSharedValue(progress ?? 0.22)
  const spin = useSharedValue(0)
  const indeterminate = progress == null
  useEffect(() => {
    p.value = withTiming(progress ?? 0.22, { duration: 220, easing: Easing.out(Easing.quad) })
  }, [progress, p])
  useEffect(() => {
    if (indeterminate && !reduced) spin.value = withRepeat(withTiming(360, { duration: 1100, easing: Easing.linear }), -1, false)
    else {
      cancelAnimation(spin)
      spin.value = 0
    }
  }, [indeterminate, reduced, spin])
  const arc = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - p.value) }))
  const rot = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value - 90}deg` }] }))
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size }, rot]}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <ACircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} animatedProps={arc} />
      </Svg>
    </Animated.View>
  )
}

export function confirmRemove(t: ReturnType<typeof useI18n>['t'], name: string, run: () => void) {
  const title = t({ en: 'Remove download?', bn: 'ডাউনলোড মুছবেন?', ar: 'حذف التنزيل؟' })
  const body = t({ en: `${name} will stream again when you play it.`, bn: `${name} আবার শুনলে স্ট্রিম হবে।`, ar: `ستُبث ${name} عبر الإنترنت عند تشغيلها.` })
  if (Platform.OS === 'web') return run()
  Alert.alert(title, body, [
    { text: t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }), style: 'cancel' },
    { text: t({ en: 'Remove', bn: 'মুছুন', ar: 'حذف' }), style: 'destructive', onPress: run },
  ])
}

/** round download / progress / downloaded control for one surah of one reciter */
export function DownloadButton({ reciterId, surah, size = 34, tint }: { reciterId: number; surah: number; size?: number; tint?: string }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const st = useDownloadStatus(reciterId, surah)
  if (!canDownload(reciterId)) return null
  const name = surahName(surah, lang)
  const color = tint ?? c.primary
  const busy = st.kind === 'running' || st.kind === 'queued'
  const label =
    st.kind === 'done'
      ? t({ en: `${name} downloaded — remove`, bn: `${name} ডাউনলোড হয়েছে — মুছুন`, ar: `${name} منزّلة — حذف` })
      : busy
        ? t({ en: `Cancel download of ${name}`, bn: `${name} ডাউনলোড বাতিল`, ar: `إلغاء تنزيل ${name}` })
        : t({ en: `Download ${name} for offline`, bn: `${name} অফলাইনের জন্য ডাউনলোড`, ar: `تنزيل ${name} للاستماع دون اتصال` })
  const onPress = () => {
    if (st.kind === 'done') return confirmRemove(t, name, () => removeDownload(reciterId, surah))
    if (busy) return cancelDownload(reciterId, surah)
    haptic.tap()
    downloadSurah(reciterId, surah)
  }
  return (
    <PressableScale
      haptics={busy ? 'select' : false}
      scaleTo={0.88}
      hitSlop={6}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={st.kind === 'running' && st.progress != null ? { min: 0, max: 100, now: Math.round(st.progress * 100) } : undefined}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      {busy ? (
        <>
          <Ring size={size - 4} progress={st.kind === 'running' ? st.progress : null} color={color} track={c.border} />
          <View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: color }} />
        </>
      ) : st.kind === 'done' ? (
        <Glyph name="checkCircle" size={size * 0.56} color={color} />
      ) : (
        <Glyph name="download" size={size * 0.52} color={c.mutedForeground} />
      )}
    </PressableScale>
  )
}

const ERR: Record<DownloadError, { en: string; bn: string; ar: string }> = {
  offline: { en: 'You’re offline — downloads resume when you reconnect and try again.', bn: 'আপনি অফলাইনে — সংযোগ ফিরলে আবার চেষ্টা করুন।', ar: 'أنت غير متصل — أعد المحاولة عند الاتصال.' },
  space: { en: 'Not enough storage — free up space or remove some downloads.', bn: 'জায়গা কম — কিছু জায়গা খালি করুন বা ডাউনলোড মুছুন।', ar: 'المساحة غير كافية — أفرغ بعض المساحة أو احذف تنزيلات.' },
  network: { en: 'Download failed. Check your connection and try again.', bn: 'ডাউনলোড ব্যর্থ। সংযোগ দেখে আবার চেষ্টা করুন।', ar: 'فشل التنزيل. تحقق من اتصالك وأعد المحاولة.' },
  unsupported: { en: 'This reciter streams ayah by ayah and can’t be downloaded — pick a word-sync reciter.', bn: 'এই ক্বারীর তিলাওয়াত আয়াত অনুযায়ী স্ট্রিম হয়, ডাউনলোড করা যায় না — শব্দ-সিঙ্ক ক্বারী বেছে নিন।', ar: 'هذا القارئ يُبث آية بآية ولا يمكن تنزيله — اختر قارئًا بتزامن الكلمات.' },
}

// shared across every mounted listener (Listen, Downloads, the player sheet) so one failure = one toast
let last = ''
let lastAt = 0

/** toasts download failures (one per burst: a batch failing offline shows a single message) */
export function useDownloadErrorToasts() {
  const { t, lang } = useI18n()
  useEffect(() => {
    return onDownloadError(({ key, error }) => {
      const now = Date.now()
      if (error === last && now - lastAt < 4000) return
      last = error
      lastAt = now
      const p = parseDlKey(key)
      const base = t(ERR[error])
      toast(error === 'network' && p ? `${surahName(p.surah, lang)} · ${base}` : base, { kind: 'error', icon: error === 'offline' ? 'offline' : 'download' })
    })
  }, [t, lang])
}

/** open the Downloads screen; from a modal (settings / player) close it first so the page isn't hidden behind */
export function openDownloads(fromModal = false) {
  if (fromModal && router.canGoBack()) {
    router.back()
    setTimeout(() => router.push('/downloads' as never), 350)
  } else router.push('/downloads' as never)
}
