/** Good deeds and fasting for the selected day. */
import { useState } from 'react'
import { ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { useWorship } from '@shared/lib/stores/worship'
import { CUSTOM_NAME_MAX, customDeeds, DEEDS, deedOn, toggledDeed } from '@shared/lib/worship/deeds'
import type { FastValue } from '@shared/lib/worship/codec'
import type { FastKind } from '@shared/lib/worship/fasts'
import { WORSHIP_HADITH } from '@shared/lib/worship/hadith'
import { awayText, FAST_HADITH, FAST_NAME, W } from '@shared/lib/worship/text'
import { Chip, Glyph, IconButton, PressableScale, Txt, inputText } from '@/components/ui'
import { uiFont } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { Sheet } from '../reader/sheet'
import { Crescent } from './art'
import { HadithLine, Part, useW } from './bits'
import type { Day } from './day'

export function Deeds({ d }: { d: Day }) {
  const { c } = useTheme()
  const w = useW()
  const mark = useWorship((s) => s.mark)
  const [edit, setEdit] = useState(false)
  return (
    <Part title={w.t(W.deeds)} action={w.t(W.whichDeeds)} onAction={() => setEdit(true)}>
      {d.deeds.length ? (
        d.deeds.map(({ deed, state }) => {
          const on = state !== 'open'
          return (
            <View key={deed.key} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <PressableScale
                haptics={false} scaleTo={0.98} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                accessibilityLabel={`${w.t(deed.name)}${state === 'auto' ? `, ${w.t(W.deedAuto)}` : ''}`}
                onPress={() => {
                  if (on) haptic.select()
                  else haptic.success()
                  mark(d.date, deed.field, toggledDeed(state, !!deed.auto))
                }}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 50, paddingVertical: space.xs }}
              >
                <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: on ? (state === 'auto' ? 'transparent' : c.primary) : c.border, backgroundColor: on ? (state === 'auto' ? c.accent : c.primary) : 'transparent' }}>
                  {on ? <Glyph name="check" size={13} color={state === 'auto' ? c.primary : c.primaryForeground} weight="bold" /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt>{w.t(deed.name)}</Txt>
                  {state === 'auto' ? <Txt variant="caption" tone="muted">{w.t(W.deedAuto)}</Txt> : null}
                </View>
              </PressableScale>
              {deed.href && !on && d.isOpen ? (
                <PressableScale haptics="select" hitSlop={10} onPress={() => router.push(deed.href as never)} accessibilityLabel={`${w.t(W.open)}: ${w.t(deed.name)}`} style={{ paddingHorizontal: space.sm, paddingVertical: space.sm }}>
                  <Txt variant="callout" weight="semi" tone="primary">{w.t(W.open)}</Txt>
                </PressableScale>
              ) : null}
            </View>
          )
        })
      ) : (
        <Txt variant="callout" tone="muted">{w.t(W.noDeeds)}</Txt>
      )}
      <HadithLine h={WORSHIP_HADITH.constant} style={{ marginTop: space.md }} />
      <DeedPicker open={edit} onClose={() => setEdit(false)} />
    </Part>
  )
}

function DeedPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme()
  const w = useW()
  const prefs = useWorship((s) => s.prefs)
  const setPref = useWorship((s) => s.setPref)
  const add = useWorship((s) => s.addDeed)
  const remove = useWorship((s) => s.removeDeed)
  const [name, setName] = useState('')
  const own = customDeeds({ prefs })
  const submit = () => {
    if (!add(name)) return
    haptic.success()
    setName('')
  }
  return (
    <Sheet open={open} onClose={onClose} title={w.t(W.whichDeeds)} keyboardAware>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.lg, gap: space.lg }}>
        <Txt variant="callout" tone="muted">{w.t(W.few)}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {DEEDS.map((x) => {
            const on = deedOn({ prefs }, x)
            return <Chip key={x.key} label={w.t(x.name)} selected={on} onPress={() => setPref(x.key, !on)} style={{ height: 40 }} />
          })}
        </View>
        {own.map((x) => (
          <View key={x.key} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Txt style={{ flex: 1 }}>{x.name.en}</Txt>
            <IconButton icon="close" size={34} tone="clear" label={`${w.t(W.remove)}: ${x.name.en}`} haptics="select" onPress={() => remove(x.key)} />
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <TextInput
            value={name} onChangeText={setName} maxLength={CUSTOM_NAME_MAX} onSubmitEditing={submit} returnKeyType="done" submitBehavior="submit"
            placeholder={w.t(W.deedPlaceholder)} placeholderTextColor={c.mutedForeground} accessibilityLabel={w.t(W.deedOwn)}
            style={[{ flex: 1, height: 46, borderRadius: radius.pill, backgroundColor: c.secondary, paddingHorizontal: space.lg, color: c.foreground, fontSize: 16, fontFamily: uiFont(w.lang), textAlign: w.rtl ? 'right' : 'left' }, inputText]}
          />
          <IconButton icon="plus" tone="primary" size={46} label={w.t(W.deedOwn)} disabled={!name.trim()} haptics={false} onPress={submit} />
        </View>
      </ScrollView>
    </Sheet>
  )
}

export function Fasting({ d }: { d: Day }) {
  const { c } = useTheme()
  const w = useW()
  const mark = useWorship((s) => s.markFast)
  const f = d.fast
  const ramadan = f.kinds.includes('ramadan')
  const value = f.value as FastValue | undefined
  const choices: [FastValue, string][] = [['y', w.t(d.isOpen ? W.fastedToday : W.fasted)], ['u', w.t(W.fastMakeUp)]]
  if (ramadan) choices.splice(1, 1, ['m', w.t(W.fastMissed)], ['q', w.t(W.fastToQada)])
  const hadith = FAST_HADITH[(f.kinds.find((k) => k !== 'ramadan') ?? f.coming[0]?.kind) as FastKind]
  return (
    <Part title={w.t(W.fasting)}>
      {f.closed ? (
        <Txt variant="callout">{w.t(f.closed === 'eid' ? W.noFastEid : W.noFastTashreeq)}</Txt>
      ) : d.excused ? (
        ramadan ? <Txt variant="callout" tone="muted">{w.t(W.fastExcused)}</Txt> : null
      ) : (
        <View style={{ gap: space.md }}>
          {f.kinds.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Crescent size={18} color={c.gold} />
              <Txt variant="callout" weight="semi" style={{ flex: 1 }}>{f.kinds.map((k) => w.t(FAST_NAME[k])).join(' · ')}</Txt>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {choices.map(([v, label]) => (
              <Chip
                key={v} haptics={false} label={label} selected={value === v} style={{ height: 40, paddingHorizontal: space.lg }}
                onPress={() => {
                  if (value !== v && (v === 'y' || v === 'u')) haptic.success()
                  else haptic.select()
                  mark(d.date, value === v ? null : v)
                }}
              />
            ))}
          </View>
        </View>
      )}
      {f.shawwal !== null ? <Txt variant="callout" tone="muted" style={{ marginTop: space.md }}>{w.t(FAST_NAME.shawwal)}: {w.t(W.shawwalOf(f.shawwal, w.n))}</Txt> : null}
      {f.coming.length ? (
        <View style={{ marginTop: space.xl }}>
          <Txt variant="caption" weight="semi" tone="muted">{w.t(W.comingUp)}</Txt>
          {f.coming.map((x, i) => (
            <View key={x.kind} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: c.border }}>
              <View style={{ flex: 1 }}>
                <Txt variant="callout" weight="semi">{w.t(FAST_NAME[x.kind])}</Txt>
                <Txt variant="caption" tone="muted">{w.date(x.from, { day: 'numeric', month: 'short' })}{x.to !== x.from && x.kind !== 'monthu' ? ` – ${w.date(x.to, { day: 'numeric', month: 'short' })}` : ''}</Txt>
              </View>
              <Txt variant="caption" tone="muted">{w.t(awayText(x.daysAway, w.n))}</Txt>
            </View>
          ))}
        </View>
      ) : null}
      {hadith ? <HadithLine h={hadith} style={{ marginTop: space.sm }} /> : null}
    </Part>
  )
}
