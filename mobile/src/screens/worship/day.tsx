import { useState } from 'react'
import { AccessibilityInfo, View } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { useWorship } from '@shared/lib/stores/worship'
import type { Prayer, PrayerValue } from '@shared/lib/worship/codec'
import type { useWorshipDay } from '@shared/lib/worship/hooks'
import { isPrayed } from '@shared/lib/worship/insights'
import { PRAYER_NAME, STATUS, W } from '@shared/lib/worship/text'
import { Chip, PressableScale, Txt } from '@/components/ui'
import { haptic } from '@/lib/haptics'
import { space } from '@/theme/tokens'
import { ArchWindow, type WindowLook } from './art'
import { useW } from './bits'

export type Day = ReturnType<typeof useWorshipDay>
const CHOICES: PrayerValue[] = ['o', 'j', 'l', 'm', 'q']

/**
 * The five windows of a day. A tap marks a prayer as prayed on time and offers the finer choices underneath; a tap on
 * a marked one, or a long press, only opens the choices. VoiceOver gets every choice as a custom action.
 * `children` sits under the windows while no choice is open.
 */
export function DayWindows({ d, witr, children }: { d: Day; witr: boolean; children?: React.ReactNode }) {
  const w = useW()
  const mark = useWorship((s) => s.markPrayer)
  const [open, setOpen] = useState<{ date: string; prayer: Prayer } | null>(null)
  const [width, setWidth] = useState(0)
  const gap = 8
  const size = Math.min(76, (width - gap * 4) / 5)
  const nameOf = (p: Prayer) => w.t(p === 'dhuhr' && d.day.friday ? PRAYER_NAME.jumuah : PRAYER_NAME[p])
  const sel = open && open.date === d.date ? d.prayers.find((p) => p.prayer === open.prayer && p.markable) : undefined

  const choose = (p: Prayer, v: PrayerValue | null) => {
    mark(d.date, p, v, witr)
    if (v === 'o' || v === 'j') haptic.success()
    else haptic.select()
    AccessibilityInfo.announceForAccessibility(`${nameOf(p)}, ${w.t(v ? STATUS[v].long : W.notMarked)}`)
  }

  return (
    <View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: width ? undefined : 142 }}>
        {width > 0
          ? d.prayers.map((p) => {
              const v = p.value as PrayerValue | undefined
              const look: WindowLook = v ?? (d.excused ? 'rest' : p.markable ? 'open' : 'coming')
              const now = p.phase === 'now' && !d.excused
              const time = w.clock(p.window.at, d.tz)
              return (
                <PressableScale
                  key={p.prayer}
                  // PressableScale dims what is disabled; a prayer still to come only looks quiet, so it stays enabled and inert
                  scaleTo={p.markable ? 0.94 : 1}
                  haptics={false}
                  accessibilityLabel={`${nameOf(p.prayer)}, ${v ? w.t(STATUS[v].long) : p.markable ? w.t(d.excused ? W.excused : W.notMarked) : w.t(W.opensAt(time))}`}
                  accessibilityHint={p.markable && !v ? w.t(W.tap) : undefined}
                  accessibilityState={{ disabled: !p.markable, expanded: sel === p }}
                  accessibilityActions={p.markable ? [...CHOICES.map((x) => ({ name: x, label: w.t(STATUS[x].long) })), ...(v ? [{ name: 'clear', label: w.t(W.clear) }] : [])] : undefined}
                  onAccessibilityAction={(e) => choose(p.prayer, e.nativeEvent.actionName === 'clear' ? null : (e.nativeEvent.actionName as PrayerValue))}
                  delayLongPress={320}
                  onLongPress={() => {
                    if (!p.markable) return
                    haptic.firm()
                    setOpen({ date: d.date, prayer: p.prayer })
                  }}
                  onPress={() => {
                    if (!p.markable) return
                    if (sel === p) {
                      haptic.select()
                      return setOpen(null)
                    }
                    if (v || d.excused) haptic.select()
                    else choose(p.prayer, 'o')
                    setOpen({ date: d.date, prayer: p.prayer })
                  }}
                  style={{ width: (width - gap * 4) / 5, alignItems: 'center', gap: space.sm }}
                >
                  <ArchWindow prayer={p.prayer} look={look} now={now} width={size} />
                  <View style={{ alignItems: 'center' }}>
                    <Txt variant="caption" weight={now || isPrayed(v) ? 'bold' : 'semi'} tone={p.markable ? 'fg' : 'muted'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.25}>{nameOf(p.prayer)}</Txt>
                    <Txt variant="micro" tone={v === 'j' ? 'gold' : 'muted'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} maxFontSizeMultiplier={1.2} style={{ letterSpacing: 0, fontVariant: ['tabular-nums'] }}>{v ? w.t(STATUS[v].short) : time}</Txt>
                  </View>
                </PressableScale>
              )
            })
          : null}
      </View>
      {sel ? (
        <Animated.View key={sel.prayer} entering={FadeIn.duration(180)} exiting={FadeOut.duration(100)} style={{ marginTop: space.lg, gap: space.md }}>
          <Txt variant="caption" tone="muted" center>{w.t(W.howWas(nameOf(sel.prayer)))}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm }}>
            {CHOICES.map((v) => (
              <Chip key={v} haptics={false} selected={sel.value === v} label={w.t(v === 'q' ? STATUS.q.long : STATUS[v].short)} onPress={() => { choose(sel.prayer, v); setOpen(null) }} style={{ height: 40, paddingHorizontal: space.lg }} />
            ))}
            {sel.value ? (
              <PressableScale haptics={false} onPress={() => { choose(sel.prayer, null); setOpen(null) }} style={{ height: 40, justifyContent: 'center', paddingHorizontal: space.md }}>
                <Txt variant="caption" weight="semi" tone="muted">{w.t(W.clear)}</Txt>
              </PressableScale>
            ) : null}
          </View>
        </Animated.View>
      ) : (
        children
      )}
    </View>
  )
}

/** the one line under the windows */
export function useDayLine(d: Day, untouched: boolean) {
  const w = useW()
  if (d.excused) return w.t(W.excusedOn)
  if (d.lateNight) return w.t(W.lateNight)
  if (untouched) return w.t(W.hint)
  if (d.isOpen && d.current) {
    const { prayer, phase } = d.current
    const name = w.t(PRAYER_NAME[prayer])
    return phase === 'now' ? w.t(W.openUntil(name, w.clock(d.open.windows[prayer].end, d.tz))) : w.t(W.nextIs(name, w.clock(d.open.windows[prayer].at, d.tz)))
  }
  return w.t(W.prayedOf(d.prayed, w.n))
}
