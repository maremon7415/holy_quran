/**
 * Reader settings — every change writes to the shared `useReader` store (persisted as
 * `noor-reader`, same shape as noorquran.io → synced) and the reader behind updates live.
 * Native controls from @expo/ui (SwiftUI / Compose) for sliders and switches.
 */
import { memo } from 'react'
import { ScrollView, Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { Host, Slider, Switch } from '@expo/ui'
import { useShallow } from 'zustand/react/shallow'
import { useReader, isBtOn, type ArabicFont } from '@shared/lib/stores/reader'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { Segmented } from '@/components/segmented'
import { useTheme } from '@/theme/theme'
import { quranFonts, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useReaderUi } from '@/features/reader/ui-store'
import { tajweedLegend, tajweedColor } from '@/features/reader/tajweed'
import { ThemePicker } from '../settings/theme-picker'
import { clampLineSpacing, effectiveComfort } from '@shared/lib/reader/comfort'
import { Sheet } from './sheet'
import { arabicStyle } from './arabic-text'

const SAMPLE = 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ'

export function SettingsSheet() {
  const open = useReaderUi((s) => s.settings)
  const { t } = useI18n()
  const reset = useReader((s) => s.reset)
  const close = () => useReaderUi.getState().set({ settings: false })
  return (
    <Sheet
      open={open}
      onClose={close}
      title={t({ en: 'Reading settings', bn: 'পড়ার সেটিংস', ar: 'إعدادات القراءة' })}
      height={0.86}
      accessory={
        <PressableScale
          haptics="firm"
          onPress={() => reset()}
          accessibilityLabel={t({ en: 'Reset to defaults', bn: 'ডিফল্টে ফেরান', ar: 'إعادة الضبط' })}
          style={{ height: 34, paddingHorizontal: space.md, borderRadius: radius.pill, justifyContent: 'center' }}>
          <Txt variant="caption" weight="bold" tone="primary">
            {t({ en: 'Reset', bn: 'রিসেট', ar: 'إعادة' })}
          </Txt>
        </PressableScale>
      }>
      {open ? <Body /> : null}
    </Sheet>
  )
}

function Body() {
  const { c, dark } = useTheme()
  const { t, n, lang } = useI18n()
  const p = useReader(useShallow((s) => s))
  const set = p.set
  const seed = c.primary
  const scheme = dark ? 'dark' : 'light'
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxxl, gap: space.xl }} showsVerticalScrollIndicator={false}>
      <Preview />

      <Group title={t({ en: 'Layout', bn: 'বিন্যাস', ar: 'العرض' })}>
        <Segmented
          value={p.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { value: 'translation', label: t({ en: 'Translation', bn: 'অনুবাদ', ar: 'مع الترجمة' }) },
            { value: 'reading', label: t({ en: 'Reading (Mushaf)', bn: 'তিলাওয়াত (মুসহাফ)', ar: 'المصحف' }) },
          ]}
        />
      </Group>

      <Group title={t({ en: 'Quran font', bn: 'কুরআনের ফন্ট', ar: 'خط المصحف' })}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {(Object.keys(quranFonts) as ArabicFont[]).map((f) => (
            <FontTile key={f} font={f} selected={p.arabicFont === f} onPress={() => set({ arabicFont: f })} />
          ))}
        </View>
      </Group>

      <Group title={t({ en: 'Text size', bn: 'লেখার আকার', ar: 'حجم الخط' })}>
        <SizeRow label={t({ en: 'Arabic', bn: 'আরবি', ar: 'العربية' })} value={p.arabicSize} min={22} max={56} display={n(p.arabicSize)} onChange={(v) => set({ arabicSize: v })} seed={seed} scheme={scheme} glyph="ع" />
        <SizeRow label={t({ en: 'Translation', bn: 'অনুবাদ', ar: 'الترجمة' })} value={p.transSize} min={13} max={26} display={n(p.transSize)} onChange={(v) => set({ transSize: v })} seed={seed} scheme={scheme} glyph="A" />
        <SizeRow label={t({ en: 'Line spacing', bn: 'লাইনের ব্যবধান', ar: 'تباعد الأسطر' })} value={Math.round((p.lineSpacing ?? 1) * 10)} min={9} max={16} display={`${(p.lineSpacing ?? 1).toFixed(1)}×`} onChange={(v) => set({ lineSpacing: clampLineSpacing(v / 10) })} seed={seed} scheme={scheme} glyph="≡" />
        <ToggleRow label={t({ en: 'Large text / easy-read', bn: 'বড় লেখা / সহজ পাঠ', ar: 'نص كبير / قراءة مريحة' })} hint={t({ en: 'Bigger translation and more line spacing', bn: 'বড় অনুবাদ ও বেশি লাইন ব্যবধান', ar: 'ترجمة أكبر وتباعد أسطر أوسع' })} value={!!p.easyRead} onChange={(v) => set({ easyRead: v })} seed={seed} scheme={scheme} />
        <Txt variant="caption" tone="muted" style={{ paddingBottom: space.sm }}>
          {t({ en: 'Tip: pinch the page with two fingers to resize the text.', bn: 'টিপস: দুই আঙুলে পিঞ্চ করে লেখার আকার বদলান।', ar: 'تلميح: اضغط بإصبعين على الصفحة لتغيير حجم الخط.' })}
        </Txt>
      </Group>

      <Group title={t({ en: 'Theme', bn: 'থিম', ar: 'السمة' })}>
        <View style={{ paddingVertical: space.sm }}>
          <ThemePicker maxWidth={440} inset={2 * (space.xl + space.lg) + 2} compact />
        </View>
      </Group>

      <Group title={t({ en: 'Show', bn: 'দেখান', ar: 'إظهار' })}>
        <ToggleRow label={t({ en: 'English translation', bn: 'ইংরেজি অনুবাদ', ar: 'الترجمة الإنجليزية' })} value={p.showEn} onChange={(v) => set({ showEn: v })} seed={seed} scheme={scheme} />
        {p.showEn ? (
          <Animated.View entering={FadeIn.duration(200)} style={{ paddingBottom: space.sm }}>
            <Segmented
              value={p.enEdition}
              onChange={(enEdition) => set({ enEdition })}
              options={[
                { value: 'sahih', label: 'Saheeh International' },
                { value: 'haleem', label: 'Abdel Haleem' },
              ]}
            />
          </Animated.View>
        ) : null}
        <ToggleRow label={t({ en: 'Bangla translation', bn: 'বাংলা অনুবাদ', ar: 'الترجمة البنغالية' })} value={p.showBn} onChange={(v) => set({ showBn: v })} seed={seed} scheme={scheme} />
        <ToggleRow label={t({ en: 'Bangla pronunciation (uccharon)', bn: 'বাংলা উচ্চারণ', ar: 'النطق بالبنغالية' })} value={isBtOn(p.showBt, lang)} onChange={(v) => set({ showBt: v })} seed={seed} scheme={scheme} />
        <ToggleRow label={t({ en: 'Transliteration', bn: 'ইংরেজি প্রতিবর্ণীকরণ', ar: 'النقحرة اللاتينية' })} value={p.showTl} onChange={(v) => set({ showTl: v })} seed={seed} scheme={scheme} />
      </Group>

      <Group title={t({ en: 'Study', bn: 'অধ্যয়ন', ar: 'الدراسة' })}>
        <ToggleRow label={t({ en: 'Word by word', bn: 'শব্দে শব্দে অর্থ', ar: 'كلمة بكلمة' })} hint={t({ en: 'Tap a word to hear it', bn: 'শব্দে ট্যাপ করে শুনুন', ar: 'اضغط الكلمة لسماعها' })} value={p.wordByWord} onChange={(v) => set({ wordByWord: v })} seed={seed} scheme={scheme} />
        {p.wordByWord ? (
          <Animated.View entering={FadeIn.duration(200)} style={{ paddingBottom: space.sm }}>
            <Segmented
              value={p.wbwLang}
              onChange={(wbwLang) => set({ wbwLang })}
              options={[
                { value: 'en', label: t({ en: 'English meanings', bn: 'ইংরেজি অর্থ', ar: 'معاني إنجليزية' }) },
                { value: 'bn', label: t({ en: 'Bangla meanings', bn: 'বাংলা অর্থ', ar: 'معاني بنغالية' }) },
              ]}
            />
          </Animated.View>
        ) : null}
        <ToggleRow label={t({ en: 'Tajweed colours', bn: 'তাজবীদ রং', ar: 'ألوان التجويد' })} value={p.tajweed} onChange={(v) => set({ tajweed: v })} seed={seed} scheme={scheme} />
        {p.tajweed ? (
          <Animated.View entering={FadeIn.duration(220)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs + 2, paddingBottom: space.sm }}>
            {tajweedLegend.map((r) => (
              <View key={r.cls} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.sm, height: 26, borderRadius: radius.pill, backgroundColor: c.secondary }}>
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: tajweedColor(r.cls, dark) ?? r.color }} />
                <Txt variant="micro" weight="semi" style={{ letterSpacing: 0 }}>
                  {t({ en: r.en, bn: r.bn, ar: r.ar })}
                </Txt>
              </View>
            ))}
          </Animated.View>
        ) : null}
        <ToggleRow label={t({ en: 'Follow the recitation', bn: 'তিলাওয়াতের সাথে স্ক্রল', ar: 'متابعة التلاوة تلقائيًا' })} value={p.autoScroll} onChange={(v) => set({ autoScroll: v })} seed={seed} scheme={scheme} />
      </Group>
    </ScrollView>
  )
}

function Preview() {
  const { c } = useTheme()
  const { lang } = useI18n()
  const p = useReader(useShallow((s) => ({ spacing: s.lineSpacing, easy: s.easyRead, font: s.arabicFont, size: s.arabicSize, tsize: s.transSize, showEn: s.showEn, showBn: s.showBn, showBt: s.showBt })))
  const cf = effectiveComfort({ arabicSize: p.size, transSize: p.tsize, lineSpacing: p.spacing, easyRead: p.easy })
  const st = arabicStyle(p.font, cf.arabicSize, cf.lineScale)
  const ts = cf.transSize
  const ls = cf.lineScale
  return (
    <View style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, padding: space.lg, gap: space.sm }}>
      <Text style={[st, { color: c.arabic }]} allowFontScaling={false}>
        {SAMPLE}
        <Text style={{ color: c.gold }}>{' \uFD3F٢\uFD3E'}</Text>
      </Text>
      {isBtOn(p.showBt, lang) ? (
        <Txt script="bn" style={{ fontSize: ts - 1, lineHeight: Math.round((ts - 1) * 1.7 * ls), color: c.primary }}>
          আলহামদু লিল্লা-হি রাব্বিল আ-লামীন
        </Txt>
      ) : null}
      {p.showEn ? (
        <Txt script="en" weight="regular" style={{ fontSize: ts, lineHeight: Math.round(ts * 1.58 * ls) }}>
          [All] praise is [due] to Allah, Lord of the worlds —
        </Txt>
      ) : null}
      {p.showBn ? (
        <Txt script="bn" weight="regular" style={{ fontSize: ts + 1, lineHeight: Math.round((ts + 1) * 1.7 * ls) }}>
          যাবতীয় প্রশংসা আল্লাহ তাআলার যিনি সকল সৃষ্টি জগতের পালনকর্তা।
        </Txt>
      ) : null}
    </View>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const { c } = useTheme()
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase' }} accessibilityRole="header">
        {title}
      </Txt>
      <View style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.xs }}>{children}</View>
    </View>
  )
}

const FontTile = memo(function FontTile({ font, selected, onPress }: { font: ArabicFont; selected: boolean; onPress: () => void }) {
  const { c } = useTheme()
  const f = quranFonts[font]
  return (
    <PressableScale
      haptics="select"
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={f.label}
      style={{ width: '48%', flexGrow: 1, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: selected ? 2 : 1, borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.accent : c.secondary, paddingVertical: space.sm, paddingHorizontal: space.md, alignItems: 'center' }}>
      <Text style={{ fontFamily: f.family, fontSize: 26, lineHeight: Math.round(26 * f.lineHeight), color: selected ? c.accentForeground : c.arabic }} allowFontScaling={false}>
        بِسْمِ ٱللَّهِ
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {selected ? <Glyph name="check" size={11} color={c.primary} weight="bold" /> : null}
        <Txt variant="micro" weight="bold" tone={selected ? 'primary' : 'muted'} style={{ letterSpacing: 0.2 }}>
          {f.label}
        </Txt>
      </View>
    </PressableScale>
  )
})

function SizeRow({ label, value, min, max, display, onChange, seed, scheme, glyph }: { label: string; value: number; min: number; max: number; display: string; onChange: (v: number) => void; seed: string; scheme: 'light' | 'dark'; glyph: string }) {
  const { c } = useTheme()
  const step = (d: number) => {
    const v = Math.max(min, Math.min(max, value + d))
    if (v !== value) {
      haptic.select()
      onChange(v)
    }
  }
  return (
    <View style={{ paddingVertical: space.sm, gap: space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt variant="callout" weight="semi">
          {label}
        </Txt>
        <Txt variant="callout" weight="bold" tone="primary" style={{ fontVariant: ['tabular-nums'] }}>
          {display}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <PressableScale onPress={() => step(-1)} haptics={false} hitSlop={6} accessibilityLabel={`${label} −`} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="caption" weight="bold">
            {glyph}
          </Txt>
        </PressableScale>
        <Host matchContents={{ vertical: true }} style={{ flex: 1 }} seedColor={seed} colorScheme={scheme}>
          <Slider
            value={value}
            min={min}
            max={max}
            step={1}
            onValueChange={(v) => {
              const r = Math.round(v)
              if (r !== value) {
                haptic.select()
                onChange(r)
              }
            }}
          />
        </Host>
        <PressableScale onPress={() => step(1)} haptics={false} hitSlop={6} accessibilityLabel={`${label} +`} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="subheading" weight="bold">
            {glyph}
          </Txt>
        </PressableScale>
      </View>
    </View>
  )
}

function ToggleRow({ label, hint, value, onChange, seed, scheme }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; seed: string; scheme: 'light' | 'dark' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
      <View style={{ flex: 1 }}>
        <Txt variant="callout" weight="semi">
          {label}
        </Txt>
        {hint ? (
          <Txt variant="caption" tone="muted">
            {hint}
          </Txt>
        ) : null}
      </View>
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
