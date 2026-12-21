import { useState } from 'react'
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated'
import { useWorship } from '@shared/lib/stores/worship'
import { useOwed } from '@shared/lib/worship/hooks'
import { daysToFinish, estimateDays, PACES, PRAYER_KINDS, roughSpan } from '@shared/lib/worship/qada'
import type { QadaKind } from '@shared/lib/worship/state'
import { PACE_NAME, QADA_NAME, spanText, W } from '@shared/lib/worship/text'
import { Button, Chip, Glyph, IconButton, PressableScale, Txt, inputText } from '@/components/ui'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { font, radius, space } from '@/theme/tokens'
import { Sheet } from '../reader/sheet'
import { Part, SwitchRow, useW } from './bits'

/** thousands separators without Intl (Hermes formats them differently per platform) */
const group = (x: number) => String(x).replace(/\B(?=(\d{3})+$)/g, ',')

export function Qada() {
  const { c } = useTheme()
  const w = useW()
  const { owed, input, witr, pace, started } = useOwed()
  const count = useWorship((s) => s.countQada)
  const setPref = useWorship((s) => s.setPref)
  const [edit, setEdit] = useState(false)
  const [last, setLast] = useState<{ kinds: QadaKind[]; label: string } | null>(null)
  const kinds: QadaKind[] = witr ? [...PRAYER_KINDS, 'w'] : [...PRAYER_KINDS]
  const made = (ks: QadaKind[], label: string) => {
    const done = ks.filter((k) => owed[k] > 0)
    done.forEach((k) => count(k, 1, input))
    haptic.success()
    setLast({ kinds: done, label })
  }
  const any = owed.prayers > 0 || owed.z > 0
  const line = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }

  return (
    <Part title={w.t(W.qada)} action={any || started ? w.t(W.qadaEdit) : undefined} onAction={() => setEdit(true)}>
      {!any ? (
        <View style={{ gap: space.lg, alignItems: 'flex-start' }}>
          <Txt variant="callout" tone="muted">{w.t(started ? W.qadaClear : W.qadaIntro)}</Txt>
          {started ? null : <Button label={w.t(W.qadaSet)} kind="secondary" onPress={() => setEdit(true)} />}
        </View>
      ) : null}
      {owed.prayers > 0 ? (
        <View>
          <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
            <Animated.View key={owed.prayers} entering={Platform.OS === 'web' ? undefined : FadeIn.duration(220)}>
              <Txt variant="hero" script="display" weight="bold" style={{ fontVariant: ['tabular-nums'], fontSize: 46, lineHeight: 56 }} maxFontSizeMultiplier={1.2}>{w.n(group(owed.prayers))}</Txt>
            </Animated.View>
            <Txt variant="callout" tone="muted">{w.t(W.qadaLeft(owed.prayers, w.n))}</Txt>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md }}>
            {kinds.map((k) => {
              const name = w.t(QADA_NAME[k])
              return (
                <PressableScale key={k} haptics={false} disabled={owed[k] === 0} onPress={() => made([k], w.t(W.qadaPrayed(name)))} accessibilityLabel={`${name}, ${w.n(owed[k])}`} accessibilityHint={w.t(W.qadaPrayed(name))} style={{ width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 60, paddingVertical: space.sm, paddingStart: space.lg, paddingEnd: space.md, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.secondary }}>
                  <View style={{ flex: 1 }}>
                    <Txt variant="caption" tone="muted">{name}</Txt>
                    <Txt variant="subheading" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>{w.n(group(owed[k]))}</Txt>
                  </View>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}><Glyph name="check" size={14} color={c.primary} weight="bold" /></View>
                </PressableScale>
              )
            })}
          </View>
          <Button label={w.t(W.oneDay)} kind="secondary" haptics={false} onPress={() => made(kinds, w.t(W.oneDay))} style={{ marginTop: space.sm }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xl }}>
            {PACES.map((p) => <Chip key={p} label={w.t(PACE_NAME[p])} selected={p === pace} onPress={() => setPref('pace', p)} style={{ height: 38 }} />)}
          </View>
          <Txt variant="callout" style={{ marginTop: space.md }}>{w.t(W.finishes(w.t(spanText(roughSpan(daysToFinish(owed, pace)), w.n))))}</Txt>
        </View>
      ) : null}
      {owed.z > 0 ? (
        <View style={[{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md }, owed.prayers > 0 ? { marginTop: space.xl, paddingTop: space.lg, ...line } : null]}>
          <View accessible style={{ flex: 1, minWidth: 120, flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
            <Txt variant="title" script="display" weight="bold">{w.n(group(owed.z))}</Txt>
            <Txt variant="callout" tone="muted" style={{ flexShrink: 1 }}>{w.t(W.qadaFasts)}</Txt>
          </View>
          <Button label={w.t(W.qadaFastDone)} kind="secondary" size="sm" haptics={false} onPress={() => made(['z'], w.t(W.qadaFastDone))} style={{ height: 42, paddingHorizontal: space.lg }} />
        </View>
      ) : null}
      {last?.kinds.length ? (
        <Animated.View key={`${owed.prayers}-${owed.z}`} entering={FadeInDown.duration(180)} exiting={FadeOutDown.duration(120)} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.lg, paddingStart: space.lg, paddingEnd: space.sm, minHeight: 46, borderRadius: radius.pill, backgroundColor: c.accent }}>
          <Txt variant="callout" color={c.accentForeground} style={{ flex: 1 }}>{last.label}</Txt>
          <PressableScale haptics="select" hitSlop={8} onPress={() => { last.kinds.forEach((k) => count(k, -1, input)); setLast(null) }} style={{ paddingHorizontal: space.md, paddingVertical: space.sm }}>
            <Txt variant="callout" weight="bold" tone="primary">{w.t(W.undo)}</Txt>
          </PressableScale>
        </Animated.View>
      ) : null}
      <Txt variant="caption" tone="muted" style={{ marginTop: space.lg, lineHeight: 20 }}>{w.t(W.askScholar)}</Txt>
      <Sheet open={edit} onClose={() => setEdit(false)} title={w.t(W.qadaSet)} keyboardAware height={0.86}>
        <Setup onClose={() => { setEdit(false); setLast(null) }} />
      </Sheet>
    </Part>
  )
}

function Stepper({ label, hint, value, max, onChange }: { label: string; hint?: string; value: number; max: number; onChange: (n: number) => void }) {
  const { c } = useTheme()
  const w = useW()
  const step = (by: number) => onChange(Math.min(max, Math.max(0, value + by)))
  return (
    <View
      accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityHint={hint} accessibilityValue={{ text: w.n(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
    >
      <View style={{ flex: 1 }}>
        <Txt variant="callout">{label}</Txt>
        {hint ? <Txt variant="caption" tone="muted">{hint}</Txt> : null}
      </View>
      <IconButton icon="minus" size={36} style={{ backgroundColor: c.card }} label={`${label} −1`} haptics="select" disabled={value <= 0} onPress={() => step(-1)} />
      <Txt variant="subheading" weight="bold" center style={{ width: 34, fontVariant: ['tabular-nums'] }}>{w.n(value)}</Txt>
      <IconButton icon="plus" size={36} style={{ backgroundColor: c.card }} label={`${label} +1`} haptics="select" disabled={value >= max} onPress={() => step(1)} />
    </View>
  )
}

const ALL: QadaKind[] = [...PRAYER_KINDS, 'w', 'z']
function Setup({ onClose }: { onClose: () => void }) {
  const { c } = useTheme()
  const w = useW()
  const { owed, witr } = useOwed()
  const setQada = useWorship((s) => s.setQada)
  const setPref = useWorship((s) => s.setPref)
  const [from] = useState(() => Object.fromEntries(ALL.map((k) => [k, owed[k]])) as Record<QadaKind, number>)
  const [v, setV] = useState(from)
  const [est, setEst] = useState({ years: 0, months: 0, excusedPerMonth: 0 })
  const [which, setWhich] = useState<QadaKind[]>([...PRAYER_KINDS, 'w'])
  const days = estimateDays(est)
  const kinds = ALL.filter((k) => k !== 'w' || witr)
  return (
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.xl, gap: space.xxl }}>
      <View style={{ gap: space.lg, padding: space.lg, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.secondary }}>
        <Txt variant="callout" tone="muted">{w.t(W.estimateHelp)}</Txt>
        <Stepper label={w.t(W.years)} value={est.years} max={80} onChange={(years) => setEst({ ...est, years })} />
        <Stepper label={w.t(W.months)} value={est.months} max={11} onChange={(months) => setEst({ ...est, months })} />
        <Stepper label={w.t(W.monthlyRest)} hint={w.n(w.t(W.monthlyRestHint))} value={est.excusedPerMonth} max={15} onChange={(excusedPerMonth) => setEst({ ...est, excusedPerMonth })} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {kinds.filter((k) => k !== 'z').map((k) => {
            const on = which.includes(k)
            return <Chip key={k} label={w.t(QADA_NAME[k])} selected={on} onPress={() => setWhich(on ? which.filter((x) => x !== k) : [...which, k])} />
          })}
        </View>
        <Button label={days ? w.t(W.takeEstimate(w.n(group(days)))) : w.t(W.estimate)} disabled={!days || !which.length} haptics="firm" kind="secondary" style={{ backgroundColor: c.card }} onPress={() => setV({ ...v, ...Object.fromEntries(which.map((k) => [k, days])) })} />
      </View>
      <View style={{ gap: space.md }}>
        <View>
          <Txt variant="callout" weight="semi">{w.t(W.numbers)}</Txt>
          <Txt variant="caption" tone="muted">{w.t(W.numbersHelp)}</Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {kinds.map((k) => (
            <View key={k} style={{ width: '30%', flexGrow: 1, gap: space.xs }}>
              <Txt variant="caption" tone="muted">{w.t(QADA_NAME[k])}</Txt>
              <TextInput
                value={v[k] ? String(v[k]) : ''} placeholder="0" placeholderTextColor={c.mutedForeground} keyboardType="number-pad" maxLength={5} selectTextOnFocus
                accessibilityLabel={w.t(QADA_NAME[k])} onChangeText={(x) => setV({ ...v, [k]: Math.min(99999, Number(x.replace(/\D/g, ''))) })}
                style={[{ height: 46, borderRadius: radius.md, borderCurve: 'continuous', borderWidth: 1, borderColor: c.border, backgroundColor: c.card, paddingHorizontal: space.md, color: c.foreground, fontSize: 17, fontFamily: font.sansBold }, inputText]}
              />
            </View>
          ))}
        </View>
      </View>
      <SwitchRow title={w.t(W.witrToo)} body={w.t(W.witrNote)} value={witr} onChange={(x) => setPref('witr', x)} />
      <Animated.View exiting={FadeOut}>
        <Button
          label={w.t(W.save)} size="lg" haptics={false}
          onPress={() => {
            // only what was changed: a new number starts that prayer's count again on every device
            const changed = Object.fromEntries(kinds.filter((k) => v[k] !== from[k]).map((k) => [k, v[k]]))
            if (Object.keys(changed).length) setQada(changed)
            haptic.success()
            onClose()
          }}
        />
      </Animated.View>
    </ScrollView>
  )
}
