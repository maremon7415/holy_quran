/** Speed and sleep-timer sheets for the player. */
import { View } from 'react-native'
import { useReader } from '@shared/lib/stores/reader'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useSleep, type SleepMode } from '@/features/audio/store'
import { Sheet } from '@/screens/reader/sheet'
import { useNow } from '@/hooks/use-now'

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
export const REPEATS = [1, 2, 3, 5, 7, 10]

function Option({ label, sub, selected, onPress }: { label: string; sub?: string; selected: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <PressableScale haptics="select" scaleTo={0.98} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: space.lg, borderRadius: radius.lg, backgroundColor: selected ? c.accent : 'transparent', gap: space.md }}>
      <View style={{ flex: 1 }}>
        <Txt variant="callout" weight={selected ? 'bold' : 'semi'} color={selected ? c.accentForeground : c.foreground}>
          {label}
        </Txt>
        {sub ? (
          <Txt variant="caption" tone="muted">
            {sub}
          </Txt>
        ) : null}
      </View>
      {selected ? <Glyph name="check" size={16} color={c.primary} weight="bold" /> : null}
    </PressableScale>
  )
}

export function SpeedSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, n } = useI18n()
  const rate = useReader((s) => s.playbackRate)
  return (
    <Sheet open={open} onClose={onClose} title={t({ en: 'Playback speed', bn: 'গতি', ar: 'سرعة التشغيل' })}>
      <View style={{ paddingHorizontal: space.md, paddingBottom: space.md }}>
        {SPEEDS.map((s) => (
          <Option
            key={s}
            label={`${n(s)}×`}
            sub={s === 1 ? t({ en: 'Normal', bn: 'স্বাভাবিক', ar: 'عادي' }) : s < 1 ? t({ en: 'Slower — good for learning', bn: 'ধীর — শেখার জন্য ভালো', ar: 'أبطأ — مناسب للتعلّم' }) : undefined}
            selected={Math.abs(rate - s) < 0.01}
            onPress={() => {
              useReader.getState().set({ playbackRate: s })
              setTimeout(onClose, 160)
            }}
          />
        ))}
      </View>
    </Sheet>
  )
}

export function SleepSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, n } = useI18n()
  const mode = useSleep((s) => s.mode)
  const endsAt = useSleep((s) => s.endsAt)
  const now = useNow(open && endsAt ? 1000 : 3_600_000)
  const left = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 60000)) : null
  const opts: { v: SleepMode; label: string }[] = [
    { v: null, label: t({ en: 'Off', bn: 'বন্ধ', ar: 'إيقاف' }) },
    { v: 15, label: t({ en: '15 minutes', bn: '১৫ মিনিট', ar: '١٥ دقيقة' }) },
    { v: 30, label: t({ en: '30 minutes', bn: '৩০ মিনিট', ar: '٣٠ دقيقة' }) },
    { v: 60, label: t({ en: '1 hour', bn: '১ ঘণ্টা', ar: 'ساعة' }) },
    { v: 'end', label: t({ en: 'End of this surah', bn: 'সূরা শেষে', ar: 'نهاية السورة' }) },
  ]
  return (
    <Sheet open={open} onClose={onClose} title={t({ en: 'Sleep timer', bn: 'স্লিপ টাইমার', ar: 'مؤقّت النوم' })} subtitle={left != null ? t({ en: `Stops in ${left} min`, bn: `${n(left)} মিনিট পরে থামবে`, ar: `يتوقف بعد ${left} دقيقة` }) : t({ en: 'The recitation fades out gently', bn: 'তিলাওয়াত ধীরে ধীরে থামবে', ar: 'تخفت التلاوة بلطف' })}>
      <View style={{ paddingHorizontal: space.md, paddingBottom: space.md }}>
        {opts.map((o) => (
          <Option
            key={String(o.v)}
            label={o.label}
            selected={mode === o.v}
            onPress={() => {
              useSleep.getState().set(o.v)
              setTimeout(onClose, 160)
            }}
          />
        ))}
      </View>
    </Sheet>
  )
}
