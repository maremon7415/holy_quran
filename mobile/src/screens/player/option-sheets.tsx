/** Speed, sleep-timer and playback (repeat / range / loop) sheets for the player. */
import { ScrollView, View } from 'react-native'
import { Host, Switch } from '@expo/ui'
import { useReader } from '@shared/lib/stores/reader'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { ayahCount, usePlayer, usePlayerPrefs, useSleep, LOOP_COUNTS, SLEEP_MINUTES, formatRemaining, type SleepMode } from '@/features/audio/store'
import { haptic } from '@/lib/haptics'
import { Sheet } from '@/screens/reader/sheet'
import { useNow } from '@/hooks/use-now'
import { canDownload } from '@/features/downloads/manager'
import { useDownloadStatus } from '@/features/downloads/store'
import { DownloadButton, openDownloads, useDownloadErrorToasts } from '@/features/downloads/ui'

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
export const REPEATS = [1, 2, 3, 5, 7, 10]
const GAPS = [0, 1, 2, 3, 5]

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
  const left = endsAt ? formatRemaining(endsAt - now) : null
  const opts: { v: SleepMode; label: string }[] = [
    { v: null, label: t({ en: 'Off', bn: 'বন্ধ', ar: 'إيقاف' }) },
    ...SLEEP_MINUTES.map((m) => ({
      v: m as SleepMode,
      label: m === 60 ? t({ en: '1 hour', bn: '১ ঘণ্টা', ar: 'ساعة' }) : t({ en: `${m} minutes`, bn: `${n(m)} মিনিট`, ar: `${n(m)} دقيقة` }),
    })),
    { v: 'end', label: t({ en: 'End of this surah', bn: 'সূরা শেষে', ar: 'نهاية السورة' }) },
  ]
  return (
    <Sheet open={open} onClose={onClose} title={t({ en: 'Sleep timer', bn: 'স্লিপ টাইমার', ar: 'مؤقّت النوم' })} subtitle={left != null ? t({ en: `Stops in ${left}`, bn: `${left} পরে থামবে`, ar: `يتوقف بعد ${left}` }) : t({ en: 'Fades out over the last 10 seconds', bn: 'শেষ ১০ সেকেন্ডে ধীরে ধীরে থামবে', ar: 'تخفت خلال آخر ١٠ ثوانٍ' })}>
      <ScrollView style={{ maxHeight: 440 }} contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.md }} showsVerticalScrollIndicator={false}>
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
      </ScrollView>
    </Sheet>
  )
}

/**
 * Everything the web player's side panel offers that doesn't fit on the transport: repeat each
 * ayah, the play range with steppers, loop presets, continue-to-next-surah and reader auto-scroll.
 * Toggles are native @expo/ui switches (SwiftUI on iOS → Liquid Glass, Material 3 on Android).
 */
export function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c, dark } = useTheme()
  const { t, n } = useI18n()
  const queue = usePlayer((s) => s.queue)
  const key = usePlayer((s) => s.currentKey)
  const loop = usePlayer((s) => s.loop)
  const repeat = useReader((s) => s.repeatAyah)
  const loopCount = usePlayerPrefs((s) => s.loopCount)
  const gapSec = usePlayerPrefs((s) => s.gapSec)
  const autoScroll = useReader((s) => s.autoScroll)
  const autoNext = usePlayerPrefs((s) => s.autoNext)
  useDownloadErrorToasts()
  const scheme = dark ? 'dark' : 'light'
  if (!queue) return null
  const count = ayahCount(queue.surah)
  const to = Math.min(queue.to, count)
  const ayah = key ? Number(key.split(':')[1]) : queue.from
  const whole = queue.from === 1 && queue.to >= count
  const p = usePlayer.getState
  return (
    <Sheet open={open} onClose={onClose} title={t({ en: 'Playback', bn: 'প্লেব্যাক', ar: 'التشغيل' })} subtitle={t({ en: 'Repeat, range and loop', bn: 'পুনরাবৃত্তি, রেঞ্জ ও লুপ', ar: 'التكرار والنطاق والإعادة' })}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.md, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <View style={{ gap: space.sm }}>
          <Label>{t({ en: 'Repeat each ayah', bn: 'প্রতিটি আয়াত পুনরাবৃত্তি', ar: 'تكرار كل آية' })}</Label>
          <View style={{ flexDirection: 'row', gap: space.xs + 2 }}>
            {REPEATS.map((v) => (
              <ChoiceChip key={v} active={repeat === v} label={v === 1 ? t({ en: 'Off', bn: 'বন্ধ', ar: 'إيقاف' }) : `${n(v)}×`} onPress={() => useReader.getState().set({ repeatAyah: v })} />
            ))}
          </View>
        </View>

        <View style={{ gap: space.sm }}>
          <Label>{t({ en: 'Range', bn: 'রেঞ্জ', ar: 'النطاق' })}</Label>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
            <Stepper label={t({ en: 'From ayah', bn: 'শুরু', ar: 'من الآية' })} value={queue.from} min={1} max={to} onChange={(v) => p().setRange(v, queue.to)} />
            <Stepper label={t({ en: 'To ayah', bn: 'শেষ', ar: 'إلى الآية' })} value={to} min={queue.from} max={count} onChange={(v) => p().setRange(queue.from, v)} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <ChoiceChip
              grow={false}
              active={queue.from === ayah && to === ayah && loop}
              label={t({ en: 'Loop this ayah', bn: 'এই আয়াত লুপ', ar: 'تكرار هذه الآية' })}
              onPress={() => {
                p().setRange(ayah, ayah)
                p().setLoop(true)
              }}
            />
            <ChoiceChip
              grow={false}
              active={whole && !loop}
              label={t({ en: 'Whole surah', bn: 'পুরো সূরা', ar: 'السورة كاملة' })}
              onPress={() => {
                p().setRange(1, Number.MAX_SAFE_INTEGER)
                p().setLoop(false)
              }}
            />
          </View>
        </View>

        <View style={{ gap: space.sm }}>
          <Label>{t({ en: 'Loop the range', bn: 'রেঞ্জ লুপ করুন', ar: 'عدد مرات تكرار النطاق' })}</Label>
          <View style={{ flexDirection: 'row', gap: space.xs + 2 }}>
            {LOOP_COUNTS.map((v) => (
              <ChoiceChip
                key={v}
                active={loopCount === v}
                label={v === 0 ? '∞' : `${n(v)}×`}
                a11y={v === 0 ? t({ en: 'Loop forever', bn: 'অবিরাম লুপ', ar: 'تكرار بلا نهاية' }) : undefined}
                onPress={() => {
                  usePlayerPrefs.getState().set({ loopCount: v })
                  if (!loop) p().setLoop(true)
                }}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: space.sm }}>
          <Label>{t({ en: 'Pause between repeats', bn: 'পুনরাবৃত্তির মাঝে বিরতি', ar: 'وقفة بين التكرارات' })}</Label>
          <View style={{ flexDirection: 'row', gap: space.xs + 2 }}>
            {GAPS.map((v) => (
              <ChoiceChip key={v} active={gapSec === v} label={v === 0 ? t({ en: 'None', bn: 'নেই', ar: 'بلا' }) : `${n(v)}s`} onPress={() => usePlayerPrefs.getState().set({ gapSec: v })} />
            ))}
          </View>
          <Txt variant="caption" tone="muted">
            {t({ en: 'Silence after each ayah or range pass — time to recite it back.', bn: 'প্রতিটি আয়াত বা রেঞ্জ শেষে নীরবতা — নিজে আবৃত্তি করার সময়।', ar: 'صمت بعد كل آية أو دورة — وقتٌ لتردّد التلاوة.' })}
          </Txt>
        </View>

        <View style={{ borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.secondary, paddingHorizontal: space.lg, paddingVertical: space.xs }}>
          <SwitchRow label={t({ en: 'Loop the range', bn: 'রেঞ্জ লুপ', ar: 'تكرار النطاق' })} value={loop} onChange={(v) => p().setLoop(v)} seed={c.primary} scheme={scheme} />
          <View style={{ height: 1, backgroundColor: c.border }} />
          <SwitchRow label={t({ en: 'Continue to next surah', bn: 'পরের সূরায় চলুন', ar: 'المتابعة إلى السورة التالية' })} value={autoNext} onChange={(v) => usePlayerPrefs.getState().set({ autoNext: v })} seed={c.primary} scheme={scheme} />
          <View style={{ height: 1, backgroundColor: c.border }} />
          <SwitchRow label={t({ en: 'Auto-scroll reader', bn: 'রিডার অটো-স্ক্রল', ar: 'تمرير تلقائي في القارئ' })} value={autoScroll} onChange={(v) => useReader.getState().set({ autoScroll: v })} seed={c.primary} scheme={scheme} />
        </View>
        <OfflineRow surah={queue.surah} onManage={onClose} />
      </ScrollView>
    </Sheet>
  )
}

function Label({ children }: { children: string }) {
  return (
    <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
      {children}
    </Txt>
  )
}

function ChoiceChip({ label, a11y, active, onPress, grow = true }: { label: string; a11y?: string; active: boolean; onPress: () => void; grow?: boolean }) {
  const { c } = useTheme()
  return (
    <PressableScale
      haptics="select"
      scaleTo={0.94}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      accessibilityLabel={a11y ?? label}
      style={{ flex: grow ? 1 : undefined, height: 38, paddingHorizontal: grow ? 0 : space.lg, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.primary : c.secondary, borderWidth: 1, borderColor: active ? c.primary : c.border }}>
      <Txt variant="caption" weight="bold" color={active ? c.primaryForeground : c.foreground} style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1}>
        {label}
      </Txt>
    </PressableScale>
  )
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const { c } = useTheme()
  const { n } = useI18n()
  const btn = (d: -1 | 1) => {
    const off = d < 0 ? value <= min : value >= max
    return (
      <PressableScale haptics="select" scaleTo={0.86} disabled={off} onPress={() => onChange(value + d)} hitSlop={6} accessibilityLabel={`${label} ${d < 0 ? '−' : '+'}`} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: c.secondary, borderWidth: 1, borderColor: c.border }}>
        <Glyph name={d < 0 ? 'minus' : 'plus'} size={14} color={c.foreground} weight="semibold" />
      </PressableScale>
    )
  }
  return (
    <View style={{ flex: 1, gap: space.xs }}>
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }}>
        {btn(-1)}
        <Txt variant="subheading" weight="bold" style={{ fontVariant: ['tabular-nums'], minWidth: 40, textAlign: 'center' }}>
          {n(value)}
        </Txt>
        {btn(1)}
      </View>
    </View>
  )
}

function SwitchRow({ label, value, onChange, seed, scheme }: { label: string; value: boolean; onChange: (v: boolean) => void; seed: string; scheme: 'light' | 'dark' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 50 }}>
      <Txt variant="callout" weight="semi" style={{ flex: 1 }}>
        {label}
      </Txt>
      <Host matchContents seedColor={seed} colorScheme={scheme}>
        <Switch
          value={value}
          onValueChange={(v) => {
            haptic.select()
            onChange(v)
          }}
        />
      </Host>
    </View>
  )
}

/** "Available offline" for the surah in the player: download / progress / downloaded + manage link */
function OfflineRow({ surah, onManage }: { surah: number; onManage: () => void }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const rid = useReader((s) => s.reciterId)
  const st = useDownloadStatus(rid, surah)
  if (!canDownload(rid)) return null
  const sub =
    st.kind === 'done'
      ? t({ en: 'Saved on this device — plays without internet', bn: 'এই ডিভাইসে সংরক্ষিত — ইন্টারনেট ছাড়াই চলবে', ar: 'محفوظة على هذا الجهاز — تعمل دون إنترنت' })
      : st.kind === 'running'
        ? st.progress != null
          ? t({ en: `Downloading… ${Math.round(st.progress * 100)}%`, bn: `ডাউনলোড হচ্ছে… ${n(Math.round(st.progress * 100))}%`, ar: `جارٍ التنزيل… ${n(Math.round(st.progress * 100))}٪` })
          : t({ en: 'Downloading…', bn: 'ডাউনলোড হচ্ছে…', ar: 'جارٍ التنزيل…' })
        : st.kind === 'queued'
          ? t({ en: 'Waiting to download…', bn: 'ডাউনলোডের অপেক্ষায়…', ar: 'في انتظار التنزيل…' })
          : t({ en: 'Download this surah to listen offline', bn: 'অফলাইনে শুনতে এই সূরা ডাউনলোড করুন', ar: 'نزّل هذه السورة للاستماع دون اتصال' })
  return (
    <View style={{ borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.secondary, paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Txt variant="callout" weight="semi">
            {t({ en: 'Available offline', bn: 'অফলাইনে শুনুন', ar: 'متاحة دون اتصال' })}
          </Txt>
          <Txt variant="caption" tone="muted">
            {sub}
          </Txt>
        </View>
        <DownloadButton reciterId={rid} surah={surah} size={40} />
      </View>
      <PressableScale
        haptics="select"
        scaleTo={0.97}
        onPress={() => {
          onManage()
          setTimeout(() => openDownloads(true), 220)
        }}
        accessibilityRole="link"
        accessibilityLabel={t({ en: 'Manage downloads', bn: 'ডাউনলোড পরিচালনা', ar: 'إدارة التنزيلات' })}
        style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
        <Txt variant="caption" weight="bold" tone="primary">
          {t({ en: 'Manage downloads', bn: 'ডাউনলোড পরিচালনা', ar: 'إدارة التنزيلات' })}
        </Txt>
      </PressableScale>
    </View>
  )
}
