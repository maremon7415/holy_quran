import { useMemo, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { Host, Switch } from '@expo/ui'
import { useExcused } from '@shared/lib/stores/worship'
import { isSharing } from '@shared/lib/worship/excused'
import { hadithRef } from '@shared/lib/worship/hadith'
import { W } from '@shared/lib/worship/text'
import { PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { clock, dateText } from '@/lib/format'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'

/** words, digits, clock times and dates in the interface language */
export function useW() {
  const { t, n, lang, rtl } = useI18n()
  return useMemo(
    () => ({
      t, n, lang, rtl,
      clock: (ms: number, tz: string | null) => clock(ms, tz, lang),
      date: (d: string, o: Intl.DateTimeFormatOptions) => dateText(Date.parse(`${d}T12:00:00Z`), lang, { ...o, timeZone: 'UTC' }),
    }),
    [t, n, lang, rtl],
  )
}

/** a titled part of the page: a heading over a hairline, no box */
export function Part({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  const { c } = useTheme()
  return (
    <View style={{ marginTop: space.xxxl + space.xs, paddingHorizontal: gutter }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md, paddingBottom: space.sm + 2, marginBottom: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }}>
        <Txt variant="heading" script="display" weight="semi" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</Txt>
        {action ? (
          <PressableScale onPress={onAction} haptics="select" hitSlop={14}>
            <Txt variant="callout" weight="semi" tone="primary">{action}</Txt>
          </PressableScale>
        ) : null}
      </View>
      {children}
    </View>
  )
}

export function HadithLine({ h, style }: { h: { c: string; n: number; en: string; bn: string; ar: string }; style?: object }) {
  const { t, n } = useI18n()
  const book = t(hadithRef(h).book)
  return (
    <Txt variant="caption" tone="muted" style={[{ lineHeight: 21 }, style]} accessibilityRole="link" accessibilityHint={book} onPress={() => router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: h.c, number: String(h.n) } })}>
      {t(h)} <Txt variant="caption" weight="semi" tone="gold">{book} {n(h.n)}</Txt>
    </Txt>
  )
}

export function SwitchRow({ title, body, value, onChange }: { title: string; body?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.lg }}>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="callout" weight="semi">{title}</Txt>
        {body ? <Txt variant="caption" tone="muted" style={{ lineHeight: 20 }}>{body}</Txt> : null}
      </View>
      <Host matchContents colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary}>
        <Switch value={value} onValueChange={onChange} />
      </Host>
    </View>
  )
}

/** "Keep on this device only": on by default, and really keeps excused days out of sync (lib/worship/excused.ts) */
export function KeepHere() {
  const { t } = useI18n()
  const sharing = useExcused((s) => isSharing(s))
  const setShare = useExcused((s) => s.setShare)
  return <SwitchRow title={t(W.keepHere)} body={t(sharing ? W.keepHereOff : W.keepHereOn)} value={!sharing} onChange={(v) => setShare(!v)} />
}
