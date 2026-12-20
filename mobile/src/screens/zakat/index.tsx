import { useEffect, useMemo, useRef } from 'react'
import { Platform, TextInput, View } from 'react-native'
import Animated, { FadeIn, FadeInDown, LinearTransition, interpolate, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated'
import { Host, Picker } from '@expo/ui'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { calcZakat, GRAMS_PER_VORI, NISAB_GOLD_G, NISAB_SILVER_G, toGrams, ZAKAT_RATE, type WeightUnit } from '@shared/lib/zakat/calc'
import { Button, Glass, Glyph, Icon, PressableScale, Txt, inputText } from '@/components/ui'
import { Segmented } from '../_shared/segmented'
import { useI18n, uiFont } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'
import { AnimatedNumber, FeatureHero, Label, enter } from '../more/kit'
import { Disclosure } from '../learn/kit'
import { useZakatForm, type ZakatForm } from './store'

const CURRENCIES = ['৳', '$', '£', '€', 'SAR', 'AED', 'MYR', 'INR', 'PKR']
const CURRENCY_NAMES: Record<string, string> = { '৳': '৳  BDT', $: '$  USD', '£': '£  GBP', '€': '€  EUR', SAR: 'SAR  Saudi riyal', AED: 'AED  UAE dirham', MYR: 'MYR  Malaysian ringgit', INR: 'INR  Indian rupee', PKR: 'PKR  Pakistani rupee' }
const num = (s: string) => {
  const v = parseFloat(s.replace(/,/g, '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))))
  return Number.isFinite(v) && v > 0 ? v : 0
}

export function ZakatScreen() {
  const { t, n } = useI18n()
  const { c, shadow, dark } = useTheme()
  const f = useZakatForm()
  const set = useZakatForm((s) => s.set)
  const fmt = (v: number) => `${f.currency === '৳' || f.currency === '$' || f.currency === '£' || f.currency === '€' ? f.currency : `${f.currency} `}${n(v.toLocaleString('en-US', { maximumFractionDigits: 2 }))}`

  const r = useMemo(
    () =>
      calcZakat({
        cash: num(f.cash), bank: num(f.bank),
        goldGrams: toGrams(num(f.goldAmount), f.goldUnit), silverGrams: toGrams(num(f.silverAmount), f.silverUnit),
        goldPrice: num(f.goldPrice), silverPrice: num(f.silverPrice),
        business: num(f.business), receivables: num(f.receivables), investments: num(f.investments), liabilities: num(f.liabilities), basis: f.basis,
      }),
    [f.cash, f.bank, f.goldAmount, f.goldUnit, f.silverAmount, f.silverUnit, f.goldPrice, f.silverPrice, f.business, f.receivables, f.investments, f.liabilities, f.basis],
  )
  const anyInput = r.assets > 0 || r.liabilities > 0
  const scroller = useAnimatedRef<Animated.ScrollView>()
  const scrollY = useSharedValue(0)
  const viewH = useSharedValue(0)
  const resultY = useSharedValue(99999)
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y
  })

  return (
    <View style={{ flex: 1 }} onLayout={(e) => (viewH.value = e.nativeEvent.layout.height)}>
    <Animated.ScrollView ref={scroller} onScroll={onScroll} scrollEventThrottle={16} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
      <FeatureHero icon="chart" arabic="الزَّكَاة" eyebrow={t({ en: '2.5% of your wealth above nisab', bn: 'নিসাবের বেশি সম্পদের ২.৫%', ar: '2.5% من المال فوق النصاب' })} title={t({ en: 'Zakat calculator', bn: 'যাকাত ক্যালকুলেটর', ar: 'حاسبة الزكاة' })} subtitle={t({ en: 'Enter what you own and owe. Everything stays on your device.', bn: 'আপনার সম্পদ ও ঋণ লিখুন। সবকিছু আপনার ফোনেই থাকে।', ar: 'أدخل ما تملك وما عليك. كل شيء يبقى على جهازك.' })} />
      <View style={{ paddingHorizontal: gutter, gap: space.lg, marginTop: space.lg }}>
        <Animated.View entering={enter(1)} style={{ gap: space.xs }}>
          <Label style={{ marginBottom: 0 }}>{t({ en: 'Currency', bn: 'মুদ্রা', ar: 'العملة' })}</Label>
          <Host matchContents={{ vertical: true }} colorScheme={dark ? 'dark' : 'light'} seedColor={c.primary}>
            <Picker selectedValue={f.currency} onValueChange={(v) => { haptic.select(); set({ currency: String(v) }) }} appearance="menu" accessibilityLabel={t({ en: 'Currency', bn: 'মুদ্রা', ar: 'العملة' })}>
              {CURRENCIES.map((cur) => (
                <Picker.Item key={cur} value={cur} label={CURRENCY_NAMES[cur] ?? cur} />
              ))}
            </Picker>
          </Host>
        </Animated.View>

        <Animated.View entering={enter(2)} style={[{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md, borderCurve: 'continuous' }, shadow(1)]}>
          <Txt variant="subheading" script="display" weight="bold">
            {t({ en: 'Cash & savings', bn: 'নগদ ও সঞ্চয়', ar: 'النقد والمدخرات' })}
          </Txt>
          <Money label={t({ en: 'Cash in hand', bn: 'হাতে নগদ', ar: 'نقد في اليد' })} k="cash" f={f} set={set} />
          <Money label={t({ en: 'Bank & savings accounts', bn: 'ব্যাংক ও সঞ্চয় হিসাব', ar: 'حسابات بنكية' })} k="bank" f={f} set={set} />
          <Money label={t({ en: 'Money owed to you (expected)', bn: 'পাওনা (পাওয়ার আশা আছে)', ar: 'ديون لك' })} k="receivables" f={f} set={set} />
        </Animated.View>

        <Animated.View entering={enter(3)} style={[{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md, borderCurve: 'continuous' }, shadow(1)]}>
          <Txt variant="subheading" script="display" weight="bold">
            {t({ en: 'Gold & silver', bn: 'সোনা ও রূপা', ar: 'الذهب والفضة' })}
          </Txt>
          <Metal label={t({ en: 'Gold you own', bn: 'আপনার সোনা', ar: 'الذهب' })} amountKey="goldAmount" unitKey="goldUnit" priceKey="goldPrice" f={f} set={set} cur={f.currency} />
          <Metal label={t({ en: 'Silver you own', bn: 'আপনার রূপা', ar: 'الفضة' })} amountKey="silverAmount" unitKey="silverUnit" priceKey="silverPrice" f={f} set={set} cur={f.currency} />
          {r.missingGoldPrice || r.missingSilverPrice ? (
            <Txt variant="caption" tone="danger">
              {t({ en: 'Enter today’s price per gram so your gold/silver can be valued.', bn: 'সোনা/রূপার মূল্য নির্ণয়ে আজকের প্রতি গ্রামের দাম দিন।', ar: 'أدخل سعر الغرام.' })}
            </Txt>
          ) : null}
        </Animated.View>

        <Animated.View entering={enter(4)} style={[{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md, borderCurve: 'continuous' }, shadow(1)]}>
          <Txt variant="subheading" script="display" weight="bold">
            {t({ en: 'Business & investments', bn: 'ব্যবসা ও বিনিয়োগ', ar: 'التجارة والاستثمار' })}
          </Txt>
          <Money label={t({ en: 'Trade goods / inventory (market value)', bn: 'ব্যবসার পণ্য (বাজারমূল্য)', ar: 'عروض التجارة' })} k="business" f={f} set={set} />
          <Money label={t({ en: 'Shares, funds & other investments', bn: 'শেয়ার, ফান্ড ও অন্যান্য বিনিয়োগ', ar: 'أسهم واستثمارات' })} k="investments" f={f} set={set} />
        </Animated.View>

        <Animated.View entering={enter(5)} style={[{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md, borderCurve: 'continuous' }, shadow(1)]}>
          <Txt variant="subheading" script="display" weight="bold">
            {t({ en: 'Debts due now', bn: 'এখনই পরিশোধযোগ্য ঋণ', ar: 'الديون الحالّة' })}
          </Txt>
          <Money label={t({ en: 'Short-term debts you must pay', bn: 'পরিশোধযোগ্য স্বল্পমেয়াদি ঋণ', ar: 'ديون عليك' })} k="liabilities" f={f} set={set} />
        </Animated.View>

        <Animated.View entering={enter(6)} style={{ gap: space.sm }}>
          <Label style={{ marginBottom: 0 }}>{t({ en: 'Nisab is measured in', bn: 'নিসাব মাপা হবে', ar: 'يُقاس النصاب بـ' })}</Label>
          <Segmented value={f.basis} onChange={(v) => set({ basis: v })} options={[{ value: 'silver', label: t({ en: `Silver (${NISAB_SILVER_G} g)`, bn: `রূপা (${n(NISAB_SILVER_G)} গ্রাম)`, ar: `الفضة (${NISAB_SILVER_G} غ)` }) }, { value: 'gold', label: t({ en: `Gold (${NISAB_GOLD_G} g)`, bn: `সোনা (${n(NISAB_GOLD_G)} গ্রাম)`, ar: `الذهب (${NISAB_GOLD_G} غ)` }) }]} />
        </Animated.View>

        <View onLayout={(e) => (resultY.value = e.nativeEvent.layout.y)}>
          <Result r={r} fmt={fmt} anyInput={anyInput} basis={f.basis} onClear={() => (haptic.warn(), f.clear())} currency={f.currency} />
        </View>

        <Disclosure title={t({ en: 'What is nisab?', bn: 'নিসাব কী?', ar: 'ما هو النصاب؟' })}>
          <Txt variant="callout">
            {t({
              en: `Nisab is the minimum wealth after which zakat becomes due: 20 mithqal of gold (${NISAB_GOLD_G} g) or 200 dirham of silver (${NISAB_SILVER_G} g), held for one lunar year. The silver nisab is lower, so more people owe zakat by it; many scholars prefer it for the benefit of the poor. The rate is ${ZAKAT_RATE * 100}% of net zakatable wealth. 1 vori = ${GRAMS_PER_VORI} g.`,
              bn: `নিসাব হলো সেই ন্যূনতম সম্পদ, যার ওপর যাকাত ফরজ হয়: ২০ মিসকাল সোনা (${n(NISAB_GOLD_G)} গ্রাম) বা ২০০ দিরহাম রূপা (${n(NISAB_SILVER_G)} গ্রাম), এক চান্দ্র বছর হাতে থাকলে। রূপার নিসাব কম, তাই বেশি মানুষ এর আওতায় আসে; অনেক আলেম দরিদ্রদের কল্যাণে এটিকে অগ্রাধিকার দেন। হার নিট যাকাতযোগ্য সম্পদের ${n(ZAKAT_RATE * 100)}%। ১ ভরি = ${n(GRAMS_PER_VORI)} গ্রাম।`,
              ar: `النصاب أقل مال تجب فيه الزكاة: 20 مثقالًا من الذهب (${NISAB_GOLD_G} غ) أو 200 درهم من الفضة (${NISAB_SILVER_G} غ) إذا حال عليه الحول. المقدار 2.5٪.`,
            })}
          </Txt>
        </Disclosure>
        <Txt variant="micro" tone="muted" center style={{ marginBottom: space.md }}>
          {t({ en: 'This is a calculation aid, not a fatwa. Ask a qualified scholar about your situation.', bn: 'এটি হিসাবের সহায়ক, ফতোয়া নয়। নিজের পরিস্থিতি সম্পর্কে যোগ্য আলেমের কাছে জানুন।', ar: 'هذه أداة حساب وليست فتوى.' })}
        </Txt>
      </View>
    </Animated.ScrollView>
    <ZakatDock r={r} cur={f.currency} anyInput={anyInput} scrollY={scrollY} viewH={viewH} resultY={resultY} onPress={() => scroller.current?.scrollTo({ y: Math.max(0, resultY.value - 90), animated: true })} />
    </View>
  )
}

/**
 * Floating Liquid Glass summary: while the result card is below the fold, the live zakat figure rides above the
 * bottom edge (counting on the UI thread as you type); it melts away as the card scrolls into view. Tap to jump.
 */
function ZakatDock({ r, cur, anyInput, scrollY, viewH, resultY, onPress }: { r: ReturnType<typeof calcZakat>; cur: string; anyInput: boolean; scrollY: { value: number }; viewH: { value: number }; resultY: { value: number }; onPress: () => void }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const show = useAnimatedStyle(() => {
    const gap = resultY.value - (scrollY.value + viewH.value) + 70
    const v = interpolate(gap, [0, 90], [0, 1], 'clamp')
    return { opacity: v, transform: [{ translateY: (1 - v) * 24 }, { scale: 0.96 + v * 0.04 }] }
  })
  if (!anyInput) return null
  const pre = cur === '৳' || cur === '$' || cur === '£' || cur === '€' ? cur : `${cur} `
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: gutter, right: gutter, bottom: insets.bottom + space.md }, show]}>
      <PressableScale onPress={onPress} haptics="select" scaleTo={0.97} accessibilityLabel={t({ en: 'Your zakat — jump to the result', bn: 'আপনার যাকাত — ফলাফলে যান', ar: 'زكاتك — انتقل إلى النتيجة' })} style={{ borderRadius: 30 }}>
        <Glass interactive pointerEvents="none" tint={r.due ? c.primary : undefined} style={{ height: 60, borderRadius: 30, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name={r.due ? 'khatam' : 'chart'} size={28} />
          <View style={{ flex: 1 }}>
            <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
              {t({ en: 'Your zakat', bn: 'আপনার যাকাত', ar: 'زكاتك' })}
            </Txt>
            <AnimatedNumber value={r.zakat} prefix={pre} bn={lang === 'bn'} style={{ fontFamily: lang === 'bn' ? uiFont('bn', 'bold') : 'Manrope_800ExtraBold', fontSize: 20, lineHeight: 26, color: c.foreground, fontVariant: ['tabular-nums'] }} />
          </View>
          <Glyph name="chevron.down" size={16} color={c.mutedForeground} weight="bold" />
        </Glass>
      </PressableScale>
    </Animated.View>
  )
}

type NumKey = 'cash' | 'bank' | 'receivables' | 'business' | 'investments' | 'liabilities'
function Field({ label, value, onChange, prefix, suffix, flex }: { label: string; value: string; onChange: (s: string) => void; prefix?: string; suffix?: string; flex?: number }) {
  const { c } = useTheme()
  const { lang } = useI18n()
  const focus = useSharedValue(0)
  const a = useAnimatedStyle(() => ({ borderColor: focus.value ? c.primary : c.border }))
  return (
    <View style={{ gap: 4, flex }}>
      <Txt variant="caption" tone="muted" weight="semi">
        {label}
      </Txt>
      <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', height: 50, borderRadius: radius.lg, backgroundColor: c.background, borderWidth: 1.5, paddingHorizontal: space.md, gap: 6 }, a]}>
        {prefix ? (
          <Txt variant="callout" tone="muted" weight="bold">
            {prefix}
          </Txt>
        ) : null}
        <TextInput
          value={value}
          onChangeText={(s) => onChange(s.replace(/[^0-9.,০-৯]/g, ''))}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={c.mutedForeground}
          selectionColor={c.primary}
          accessibilityLabel={label}
          onFocus={() => (focus.value = withSpring(1, spring.snappy))}
          onBlur={() => (focus.value = withSpring(0, spring.snappy))}
          style={[{ flex: 1, fontFamily: uiFont(lang, 'semi'), fontSize: 17, color: c.foreground, paddingVertical: 0, fontVariant: ['tabular-nums'] }, inputText, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
        />
        {suffix ? (
          <Txt variant="caption" tone="muted" weight="bold">
            {suffix}
          </Txt>
        ) : null}
      </Animated.View>
    </View>
  )
}

function Money({ label, k, f, set }: { label: string; k: NumKey; f: ZakatForm; set: (p: Partial<ZakatForm>) => void }) {
  return <Field label={label} value={f[k]} onChange={(s) => set({ [k]: s })} prefix={f.currency} />
}

function Metal({ label, amountKey, unitKey, priceKey, f, set, cur }: { label: string; amountKey: 'goldAmount' | 'silverAmount'; unitKey: 'goldUnit' | 'silverUnit'; priceKey: 'goldPrice' | 'silverPrice'; f: ZakatForm; set: (p: Partial<ZakatForm>) => void; cur: string }) {
  const { t } = useI18n()
  const unit = f[unitKey]
  return (
    <View style={{ gap: space.sm }}>
      <Field label={label} value={f[amountKey]} onChange={(s) => set({ [amountKey]: s })} suffix={unit === 'g' ? 'g' : unit === 'vori' ? t({ en: 'vori', bn: 'ভরি', ar: 'ڤوري' }) : 'oz'} />
      <Segmented<WeightUnit> value={unit} onChange={(u) => set({ [unitKey]: u })} options={[{ value: 'vori', label: t({ en: 'Vori', bn: 'ভরি', ar: 'ڤوري' }) }, { value: 'g', label: t({ en: 'Gram', bn: 'গ্রাম', ar: 'غرام' }) }, { value: 'oz', label: t({ en: 'Ounce', bn: 'আউন্স', ar: 'أونصة' }) }]} />
      <Field label={t({ en: 'Today’s price per gram', bn: 'আজকের প্রতি গ্রামের দাম', ar: 'سعر الغرام اليوم' })} value={f[priceKey]} onChange={(s) => set({ [priceKey]: s })} prefix={cur} suffix="/g" />
    </View>
  )
}

function Result({ r, fmt, anyInput, basis, onClear, currency }: { r: ReturnType<typeof calcZakat>; fmt: (v: number) => string; anyInput: boolean; basis: 'gold' | 'silver'; onClear: () => void; currency: string }) {
  const { c, shadow } = useTheme()
  const { t, lang } = useI18n()
  const pre = currency === '৳' || currency === '$' || currency === '£' || currency === '€' ? currency : `${currency} `
  const pop = useSharedValue(1)
  const prev = useRef<boolean | null>(null)
  useEffect(() => {
    if (r.due && prev.current !== true) {
      haptic.success()
      pop.value = withSequence(withSpring(1.04, spring.bouncy), withSpring(1, spring.bouncy))
    }
    prev.current = r.due
  }, [r.due, pop])
  const a = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))
  const status = !anyInput ? 'idle' : r.due === null ? 'noprice' : r.due ? 'due' : 'below'
  return (
    <Animated.View layout={LinearTransition.springify().damping(26)} style={a}>
      <View style={[{ padding: space.xl, borderRadius: radius.xxl, backgroundColor: status === 'due' ? c.primary : c.card, borderWidth: 1, borderColor: status === 'due' ? c.primary : c.border, gap: space.sm, borderCurve: 'continuous' }, shadow(2)]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name={status === 'due' ? 'khatam' : 'chart'} size={30} />
          <Txt variant="micro" weight="bold" color={status === 'due' ? '#f6dc90' : c.gold} style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
            {t({ en: 'Your zakat', bn: 'আপনার যাকাত', ar: 'زكاتك' })}
          </Txt>
        </View>
        <AnimatedNumber value={r.zakat} prefix={pre} bn={lang === 'bn'} label={fmt(r.zakat)} duration={800} style={{ fontFamily: lang === 'bn' ? 'HindSiliguri_700Bold' : 'Manrope_800ExtraBold', fontSize: 40, lineHeight: 50, color: status === 'due' ? '#ffffff' : c.foreground, fontVariant: ['tabular-nums'] }} />
        <Animated.View key={status} entering={FadeIn.duration(220)}>
          <Txt variant="callout" color={status === 'due' ? 'rgba(255,255,255,0.88)' : undefined} tone={status === 'due' ? undefined : 'muted'}>
            {status === 'idle'
              ? t({ en: 'Fill in your wealth above to see the result.', bn: 'ফলাফল দেখতে ওপরে সম্পদ লিখুন।', ar: 'أدخل مالك لترى النتيجة.' })
              : status === 'noprice'
                ? t({ en: `Enter today’s ${basis} price per gram to compare with nisab.`, bn: `নিসাবের সাথে তুলনা করতে আজকের ${basis === 'gold' ? 'সোনা' : 'রূপা'}র প্রতি গ্রামের দাম দিন।`, ar: 'أدخل سعر الغرام لمقارنة النصاب.' })
                : status === 'due'
                  ? t({ en: 'Your net wealth has reached nisab, so zakat is due (2.5%).', bn: 'আপনার নিট সম্পদ নিসাব ছুঁয়েছে, তাই যাকাত ফরজ (২.৫%)।', ar: 'بلغ مالك النصاب فالزكاة واجبة (2.5٪).' })
                  : t({ en: 'Your net wealth is below nisab, so zakat is not due now.', bn: 'আপনার নিট সম্পদ নিসাবের নিচে, তাই এখন যাকাত ফরজ নয়।', ar: 'مالك دون النصاب فلا زكاة الآن.' })}
          </Txt>
        </Animated.View>
        {anyInput ? (
          <Animated.View entering={FadeInDown.springify().damping(24)} style={{ marginTop: space.sm, gap: 6, paddingTop: space.md, borderTopWidth: 1, borderTopColor: status === 'due' ? 'rgba(255,255,255,0.2)' : c.border }}>
            <Row label={t({ en: 'Total assets', bn: 'মোট সম্পদ', ar: 'إجمالي المال' })} v={fmt(r.assets)} on={status === 'due'} />
            <Row label={t({ en: 'Debts due', bn: 'ঋণ', ar: 'الديون' })} v={`− ${fmt(r.liabilities)}`} on={status === 'due'} />
            <Row label={t({ en: 'Net wealth', bn: 'নিট সম্পদ', ar: 'الصافي' })} v={fmt(r.net)} on={status === 'due'} bold />
            <Row label={t({ en: `Nisab (${basis === 'gold' ? 'gold' : 'silver'})`, bn: `নিসাব (${basis === 'gold' ? 'সোনা' : 'রূপা'})`, ar: 'النصاب' })} v={r.nisab === null ? '—' : fmt(r.nisab)} on={status === 'due'} />
          </Animated.View>
        ) : null}
      </View>
      {anyInput ? <Button label={t({ en: 'Clear amounts', bn: 'পরিমাণ মুছুন', ar: 'مسح' })} kind="ghost" icon="reset" onPress={onClear} style={{ marginTop: space.sm, alignSelf: 'center' }} /> : null}
    </Animated.View>
  )
}

function Row({ label, v, on, bold }: { label: string; v: string; on: boolean; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
      <Txt variant="caption" color={on ? 'rgba(255,255,255,0.75)' : undefined} tone={on ? undefined : 'muted'}>
        {label}
      </Txt>
      <Txt variant="caption" weight={bold ? 'heavy' : 'semi'} color={on ? '#ffffff' : undefined} style={{ fontVariant: ['tabular-nums'] }}>
        {v}
      </Txt>
    </View>
  )
}
