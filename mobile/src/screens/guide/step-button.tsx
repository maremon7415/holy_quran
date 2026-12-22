import { Glyph, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { radius, space } from '@/theme/tokens'
import { openSteps } from './nav'

/** "One step at a time" button on a green hero (guide articles, the salah and wudu lessons). Imports no guide data. */
export function StepModeButton({ of, at, label }: { of: string; at?: string; label?: string }) {
  const { t } = useI18n()
  const text = label ?? t({ en: 'One step at a time', bn: 'একটি করে ধাপ দেখুন', ar: 'خطوة بخطوة' })
  return (
    <PressableScale onPress={() => openSteps(of, at)} accessibilityLabel={text} style={{ marginTop: space.md, alignSelf: 'flex-start', minHeight: 48, paddingHorizontal: space.xl, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: '#f6dc90', flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Glyph name="steps" size={17} color="#123b2f" weight="bold" />
      <Txt variant="callout" weight="bold" color="#123b2f" style={{ flexShrink: 1 }}>
        {text}
      </Txt>
    </PressableScale>
  )
}
