/**
 * What a screen reader finds instead of the drawn glyphs: the page itself (adjustable: swipe up or down to turn it) and every ayah on it as
 * Unicode text, placed over its lines. Only mounted while a screen reader is on.
 */
import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform, View, type AccessibilityActionEvent } from 'react-native'
import { getMushafPage, pageAyahs } from '@shared/lib/mushaf/layout'
import { pageMetrics, type BookBox } from '@/features/mushaf/leaf'
import { pageContents } from '@/features/mushaf/contents'
import { surahName } from '@/features/reader/format'
import { useI18n } from '@/hooks/use-i18n'
import { usePageVerses } from './page-face'

export function useScreenReader() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    // a browser cannot tell (react-native-web always answers yes)
    if (Platform.OS === 'web') return
    AccessibilityInfo.isScreenReaderEnabled().then(setOn).catch(() => {})
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn)
    return () => sub.remove()
  }, [])
  return on
}

export function PageA11y({ page, x, box, onTurn, onAyah, onMenu }: { page: number; x: number; box: BookBox; onTurn: (dir: 1 | -1) => void; onAyah: (key: string) => void; onMenu: () => void }) {
  const { t, n, lang } = useI18n()
  const { data } = usePageVerses(page)
  const m = pageMetrics(box, page)
  const layout = getMushafPage(page)
  const span = new Map<string, [number, number]>()
  layout.lines.forEach((l, i) => {
    if (l.kind === 'text') for (const it of l.items) span.set(it.key, [span.get(it.key)?.[0] ?? i, i])
  })
  const actions = [
    { name: 'nextPage', label: t({ en: 'Next page', bn: 'পরের পৃষ্ঠা', ar: 'الصفحة التالية' }) },
    { name: 'previousPage', label: t({ en: 'Previous page', bn: 'আগের পৃষ্ঠা', ar: 'الصفحة السابقة' }) },
  ]
  const act = (e: AccessibilityActionEvent) => {
    const a = e.nativeEvent.actionName
    if (a === 'nextPage' || a === 'increment') onTurn(1)
    else if (a === 'previousPage' || a === 'decrement') onTurn(-1)
  }
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: 0, width: box.w, height: box.h }}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${t({ en: 'Mushaf page', bn: 'মুসহাফের পৃষ্ঠা', ar: 'صفحة المصحف' })} ${n(page)}. ${pageContents(lang, page)}. ${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${n(layout.juz)}`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate', label: t({ en: 'Show or hide the controls', bn: 'কন্ট্রোল দেখান বা লুকান', ar: 'إظهار أدوات التحكم أو إخفاؤها' }) }, ...actions]}
        onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'activate' ? onMenu() : act(e))}
        style={{ position: 'absolute', left: m.fx, right: m.fx, top: m.padT, height: m.head }}
      />
      {pageAyahs(page).map(({ key, surah, ayah }) => {
        const [a, b] = span.get(key)!
        const v = data?.find((r) => r.s === surah && r.a === ayah)
        return (
          <View
            key={key}
            accessible
            accessibilityRole="text"
            accessibilityLanguage="ar"
            accessibilityLabel={v?.ar ?? `${surahName(surah, lang)} ${n(ayah)}`}
            accessibilityValue={{ text: `${n(surah)}:${n(ayah)}` }}
            accessibilityActions={[{ name: 'activate', label: t({ en: 'Open this ayah', bn: 'আয়াতটি খুলুন', ar: 'افتح هذه الآية' }) }, ...actions]}
            onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'activate' ? onAyah(key) : act(e))}
            style={{ position: 'absolute', left: m.lx, width: m.lw, top: m.ly + a * m.rowH, height: (b - a + 1) * m.rowH }}
          />
        )
      })}
    </View>
  )
}
