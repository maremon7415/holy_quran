import { useMemo, useState } from 'react'
import { Platform, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeIn, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { calmPop } from '@/theme/motion'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Tr } from '@shared/lib/i18n/t'
import { GirihPattern, Glass, Glyph, Icon, PressableScale, StateView, Txt, type IconName, TopEdge } from '@/components/ui'
import { liquidGlass } from '@/components/ui/glass'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { Glow, SearchField, enter } from './kit'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

interface Item {
  icon: IconName
  title: Tr
  sub: Tr
  href: string
  /** featured items span the full row */
  wide?: boolean
  /** the one hero tile: green gradient, gold glow, glass icon */
  feature?: boolean
  /** other words people look for it by (search only) */
  also?: string
}
interface Section {
  title: Tr
  items: Item[]
}

const SECTIONS: Section[] = [
  {
    title: { en: 'Quran & learning', bn: 'কুরআন ও শিক্ষা', ar: 'القرآن والتعلّم' },
    items: [
      { icon: 'sparkle', title: { en: 'Ask the Quran', bn: 'কুরআনে প্রশ্ন', ar: 'اسأل القرآن' }, sub: { en: 'Find verses by meaning, in your own words', bn: 'নিজের ভাষায় প্রশ্ন করে অর্থ অনুযায়ী আয়াত খুঁজুন', ar: 'ابحث عن الآيات بالمعنى' }, href: '/ask', also: 'search ai question প্রশ্ন খুঁজুন', wide: true, feature: true },
      { icon: 'mosque', title: { en: 'Muslim guide', bn: 'মুসলিম গাইড', ar: 'دليل المسلم' }, sub: { en: 'Prayer, fasting, Hajj, the prophets and more', bn: 'নামাজ, রোজা, হজ, নবীদের জীবনী ও আরও', ar: 'الصلاة والصيام والحج والأنبياء وغيرها' }, href: '/guide', wide: true, also: 'umrah ওমরাহ عمرة janaza জানাজা islam ইসলাম' },
      { icon: 'read', title: { en: 'Mushaf book', bn: 'মুসহাফ (বই)', ar: 'المصحف' }, sub: { en: 'The 604-page Madani mushaf, with pages you turn', bn: '৬০৪ পৃষ্ঠার মাদানি মুসহাফ, পাতা উল্টে পড়ুন', ar: 'مصحف المدينة، تقلّب صفحاته بيدك' }, href: '/mushaf', wide: true },
      { icon: 'listen', title: { en: 'Listen', bn: 'শুনুন', ar: 'استمع' }, sub: { en: 'Reciters, any surah, audio that follows you', bn: 'কারী, যেকোনো সূরা ও অডিও', ar: 'القرّاء وأي سورة' }, href: '/listen', also: 'audio reciter recitation তিলাওয়াত অডিও', wide: true },
      { icon: 'tajweed', title: { en: 'Learn', bn: 'শিখুন', ar: 'تعلّم' }, sub: { en: 'Salah, wudu, tajweed', bn: 'নামাজ, অজু, তাজবীদ', ar: 'الصلاة والوضوء والتجويد' }, href: '/learn', also: 'learning শিক্ষা' },
      { icon: 'note', title: { en: 'Hadith', bn: 'হাদিস', ar: 'الحديث' }, sub: { en: 'Bukhari, Muslim & more', bn: 'বুখারী, মুসলিমসহ', ar: 'البخاري ومسلم وغيرهما' }, href: '/hadith' },
      { icon: 'topics', title: { en: 'Topics', bn: 'বিষয়ভিত্তিক', ar: 'مواضيع' }, sub: { en: 'What the Quran says about…', bn: 'কুরআন কী বলে…', ar: 'ماذا يقول القرآن عن…' }, href: '/topics' },
      { icon: 'tafsir', title: { en: 'Masayel', bn: 'মাসায়েল', ar: 'المسائل' }, sub: { en: 'Everyday fiqh Q&A with references', bn: 'দৈনন্দিন ফিকহ প্রশ্নোত্তর, রেফারেন্সসহ', ar: 'أسئلة فقهية يومية مع المراجع' }, href: '/masayel' },
      { icon: 'names', title: { en: '99 Names', bn: '৯৯ নাম', ar: 'الأسماء الحسنى' }, sub: { en: 'Asma ul-Husna', bn: 'আসমাউল হুসনা', ar: 'أسماء الله' }, href: '/names', also: 'allah asma আল্লাহ' },
      { icon: 'hifz', title: { en: 'Memorise', bn: 'হিফজ', ar: 'الحفظ' }, sub: { en: 'Learn and review by heart', bn: 'মুখস্থ ও ঝালাই করুন', ar: 'احفظ وراجع' }, href: '/hifz', also: 'hifz memorisation memorization মুখস্থ' },
    ],
  },
  {
    title: { en: 'Daily worship', bn: 'দৈনন্দিন ইবাদত', ar: 'العبادة اليومية' },
    items: [
      { icon: 'dua', title: { en: 'Duas', bn: 'দোয়া', ar: 'الأدعية' }, sub: { en: 'Authentic, with sources', bn: 'উৎসসহ সহীহ দোয়া', ar: 'أدعية موثّقة' }, href: '/duas', also: 'supplication দুআ' },
      { icon: 'tasbih', title: { en: 'Tasbih', bn: 'তাসবিহ', ar: 'التسبيح' }, sub: { en: 'Digital counter', bn: 'ডিজিটাল কাউন্টার', ar: 'عدّاد التسبيح' }, href: '/tasbih', also: 'dhikr zikr যিকির তসবিহ' },
      { icon: 'calendar', title: { en: 'Prayer calendar', bn: 'নামাজের ক্যালেন্ডার', ar: 'تقويم الصلاة' }, sub: { en: 'Month at a glance', bn: 'পুরো মাসের সময়', ar: 'الشهر بنظرة' }, href: '/prayer/calendar' },
      { icon: 'calendar', title: { en: 'Islamic events', bn: 'ইসলামী দিবস', ar: 'المناسبات الإسلامية' }, sub: { en: 'Next event countdown, Eid, Ramadan', bn: 'পরবর্তী দিবসের কাউন্টডাউন, ঈদ, রমজান', ar: 'العد التنازلي للمناسبة القادمة والعيد ورمضان' }, href: '/events', also: 'eid holiday ঈদ' },
      { icon: 'calendar', title: { en: 'Hijri converter', bn: 'হিজরি কনভার্টার', ar: 'محوّل التاريخ الهجري' }, sub: { en: 'Hijri ⇄ Gregorian dates', bn: 'হিজরি ⇄ ইংরেজি তারিখ', ar: 'هجري ⇄ ميلادي' }, href: '/hijri' },
      { icon: 'crescent', title: { en: 'Ramadan', bn: 'রমজান', ar: 'رمضان' }, sub: { en: 'Suhoor & iftar times, duas, alarms', bn: 'সেহরি-ইফতারের সময়, দোয়া, অ্যালার্ম', ar: 'أوقات السحور والإفطار والأدعية' }, href: '/ramadan', also: 'fasting sehri iftar রোজা' },
      { icon: 'sun', title: { en: 'Morning & evening adhkar', bn: 'সকাল-সন্ধ্যার যিকির', ar: 'أذكار الصباح والمساء' }, sub: { en: 'Counters, daily progress, reminders', bn: 'কাউন্টার, দৈনিক অগ্রগতি, রিমাইন্ডার', ar: 'عدّاد وتقدّم يومي وتذكيرات' }, href: '/adhkar', also: 'azkar zikr দোয়া' },
      { icon: 'qibla', title: { en: 'Qibla', bn: 'কিবলা', ar: 'القبلة' }, sub: { en: 'Live compass', bn: 'লাইভ কম্পাস', ar: 'بوصلة مباشرة' }, href: '/qibla', also: 'kaaba direction কাবা' },
    ],
  },
  {
    title: { en: 'Tools', bn: 'টুলস', ar: 'أدوات' },
    items: [
      { icon: 'bookmark', title: { en: 'Saved & recent', bn: 'সংরক্ষিত ও সাম্প্রতিক', ar: 'المحفوظات والأخيرة' }, sub: { en: 'Your bookmarked ayahs and what you read last', bn: 'বুকমার্ক করা আয়াত ও সর্বশেষ পড়া', ar: 'آياتك المحفوظة وآخر ما قرأت' }, href: '/saved', also: 'bookmarks history বুকমার্ক', wide: true },
      { icon: 'khatam', title: { en: 'Reading plan', bn: 'পাঠ পরিকল্পনা', ar: 'خطة القراءة' }, sub: { en: 'Finish the Quran in 7, 30, 60 days or a year', bn: '৭, ৩০, ৬০ দিন বা এক বছরে খতম', ar: 'اختم القرآن في ٧ أو ٣٠ أو ٦٠ يومًا أو سنة' }, href: '/plan', also: 'khatam khatm খতম', wide: true },
      { icon: 'journey', title: { en: 'My worship', bn: 'আমার আমল', ar: 'عبادتي' }, sub: { en: 'Prayers, fasts and make-ups, private to you', bn: 'নামাজ, রোজা ও কাজার ব্যক্তিগত হিসাব', ar: 'الصلاة والصيام والقضاء' }, href: '/worship', also: 'qada tracker কাজা', wide: true },
      { icon: 'listen', title: { en: 'Downloads', bn: 'ডাউনলোড', ar: 'التنزيلات' }, sub: { en: 'Surahs saved for offline listening', bn: 'অফলাইনে শোনার জন্য সংরক্ষিত সূরা', ar: 'سور محفوظة للاستماع دون اتصال' }, href: '/downloads', also: 'offline অফলাইন', wide: true },
      { icon: 'chart', title: { en: 'Zakat calculator', bn: 'যাকাত ক্যালকুলেটর', ar: 'حاسبة الزكاة' }, sub: { en: 'Nisab and the amount due, in your currency', bn: 'নিসাব ও প্রদেয় যাকাতের হিসাব', ar: 'النصاب ومقدار الزكاة' }, href: '/zakat', also: 'charity যাকাত জাকাত', wide: true }],
  },
  {
    title: { en: 'App', bn: 'অ্যাপ', ar: 'التطبيق' },
    items: [{ icon: 'settings', title: { en: 'Settings', bn: 'সেটিংস', ar: 'الإعدادات' }, sub: { en: 'Language, theme, reader, sync', bn: 'ভাষা, থিম, রিডার, সিঙ্ক', ar: 'اللغة والمظهر والمزامنة' }, href: '/settings', also: 'font dark mode account backup notifications ফন্ট নোটিফিকেশন', wide: true }],
  },
]

/** screens one level down: only offered as search results */
const DEEPER: Item[] = [
  { icon: 'mosque', title: { en: 'How to pray', bn: 'নামাজ শিক্ষা', ar: 'تعليم الصلاة' }, sub: { en: 'Salah step by step', bn: 'ধাপে ধাপে নামাজ', ar: 'الصلاة خطوة بخطوة' }, href: '/learn/salah', also: 'salat namaz' },
  { icon: 'tajweed', title: { en: 'Wudu', bn: 'অজু', ar: 'الوضوء' }, sub: { en: 'Ablution step by step', bn: 'ধাপে ধাপে অজু', ar: 'الوضوء خطوة بخطوة' }, href: '/learn/wudu', also: 'ablution ওযু' },
  { icon: 'tajweed', title: { en: 'Tajweed', bn: 'তাজবীদ', ar: 'التجويد' }, sub: { en: 'The rules of recitation', bn: 'তিলাওয়াতের নিয়ম', ar: 'أحكام التلاوة' }, href: '/learn/tajweed' },
  { icon: 'tajweed', title: { en: 'Arabic alphabet', bn: 'আরবি বর্ণমালা', ar: 'الحروف العربية' }, sub: { en: 'Letters and how they sound', bn: 'হরফ ও উচ্চারণ', ar: 'الحروف ونطقها' }, href: '/learn/arabic-alphabet', also: 'letters হরফ' },
  { icon: 'tajweed', title: { en: 'Kalima', bn: 'কালেমা', ar: 'الكلمات' }, sub: { en: 'The declarations of faith', bn: 'ঈমানের সাক্ষ্য', ar: 'كلمات الإيمان' }, href: '/learn/kalima', also: 'shahada কালিমা' },
  { icon: 'mosque', title: { en: 'Prophets', bn: 'নবীগণ', ar: 'الأنبياء' }, sub: { en: 'Part of the Muslim guide', bn: 'মুসলিম গাইডের অংশ', ar: 'من دليل المسلم' }, href: '/guide/prophets', also: 'nabi রাসূল নবী' },
  { icon: 'settings', title: { en: 'Prayer settings', bn: 'নামাজ সেটিংস', ar: 'إعدادات الصلاة' }, sub: { en: 'Calculation method, Asr and reminders', bn: 'হিসাবের পদ্ধতি, আসর ও রিমাইন্ডার', ar: 'طريقة الحساب والعصر والتذكيرات' }, href: '/prayer/settings', also: 'azan adhan আজান notification' },
]
const ALL = [...SECTIONS.flatMap((s) => s.items), ...DEEPER]
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '')
/** every word typed has to appear in the title, the line under it or the extra words, in any language */
function findItems(q: string): Item[] {
  const words = norm(q).split(/\s+/).filter(Boolean)
  const hit = (s: string) => words.every((w) => s.includes(w))
  const name = (x: Item) => norm([x.title.en, x.title.bn, x.title.ar].join(' '))
  const found = ALL.filter((x) => hit(`${name(x)} ${norm([x.sub.en, x.sub.bn, x.sub.ar, x.also ?? ''].join(' '))}`))
  return [...found.filter((x) => hit(name(x))), ...found.filter((x) => !hit(name(x)))]
}

/** `withAnchor`: the prayer screens live in another tab, which may not have been opened yet and would have no way back */
const open = (href: string) => router.push(href as never, { withAnchor: href.startsWith('/prayer/') })

export function MoreScreen() {
  const [q, setQ] = useState('')
  // small phone + large text: half-width tiles would break words, so every tile takes the full row
  const { width, fontScale } = useWindowDimensions()
  const narrow = width / fontScale < 250
  const query = q.trim()
  const found = useMemo(() => (query ? findItems(query) : []), [query])
  const tabInset = useTabBarInset(130)
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  let k = 0
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y
  })
  return (
    <>
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: tabInset, paddingTop: Platform.OS === 'ios' ? space.sm : insets.top + space.md }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      {Platform.OS !== 'ios' ? (
        <Animated.View entering={FadeIn.duration(260)} accessibilityRole="header" style={{ paddingHorizontal: gutter }}>
          <Txt variant="hero" script="display" weight="bold">
            {t({ en: 'More', bn: 'আরও', ar: 'المزيد' })}
          </Txt>
        </Animated.View>
      ) : null}
      <SearchField value={q} onChangeText={setQ} placeholder={t({ en: 'Search features', bn: 'ফিচার খুঁজুন', ar: 'ابحث في الميزات' })} style={{ marginHorizontal: gutter, marginTop: Platform.OS === 'ios' ? 0 : space.md }} />
      {query ? (
        found.length ? (
          <View style={{ paddingHorizontal: gutter - space.xs, marginTop: space.md }}>
            {found.map((it) => (
              <View key={it.href} style={{ padding: space.xs }}>
                <Tile item={it} wide />
              </View>
            ))}
          </View>
        ) : (
          <StateView icon="search" title={t({ en: 'Nothing found', bn: 'কিছু পাওয়া যায়নি', ar: 'لا نتائج' })} body={t({ en: 'Try another word. To search ayahs, use the Quran tab.', bn: 'অন্য শব্দে খুঁজুন। আয়াত খুঁজতে কুরআন ট্যাবে যান।', ar: 'جرّب كلمة أخرى. للبحث في الآيات افتح تبويب القرآن.' })} action={t({ en: 'Show all', bn: 'সব দেখুন', ar: 'عرض الكل' })} onAction={() => setQ('')} />
        )
      ) : (
        SECTIONS.map((s) => (
        <View key={s.title.en}>
          <Animated.View entering={enter(k++)} accessibilityRole="header" style={{ paddingHorizontal: gutter, marginTop: space.xl, marginBottom: space.md }}>
            <Txt variant="heading" script="display" weight="semi">
              {t(s.title)}
            </Txt>
          </Animated.View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: gutter - space.xs }}>
            {s.items.map((it) => (
              <Animated.View key={it.href} entering={enter(k++, 34)} style={{ width: it.wide || narrow ? '100%' : '50%', padding: space.xs }}>
                {it.feature ? <FeatureTile item={it} /> : <Tile item={it} wide={it.wide || narrow} />}
              </Animated.View>
            ))}
          </View>
        </View>
        ))
      )}
    </Animated.ScrollView>
    {/* iOS has a native header here; elsewhere the screen draws its own title */}
    {Platform.OS === 'ios' ? null : <TopEdge scrollY={y} />}
    </>
  )
}

function Tile({ item, wide = !!item.wide }: { item: Item; wide?: boolean }) {
  const { c, shadow } = useTheme()
  const { t } = useI18n()
  return (
    <PressableScale
      onPress={() => open(item.href)}
      scaleTo={0.97}
      accessibilityLabel={`${t(item.title)}. ${t(item.sub)}`}
      style={[{ flexGrow: 1, minHeight: wide ? 84 : 128, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, padding: space.lg, borderCurve: 'continuous', flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', gap: wide ? space.md : space.sm }, shadow(1)]}>
      <View style={{ width: 52, height: 52, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
        <Icon name={item.icon} size={36} />
      </View>
      <View style={{ flex: wide ? 1 : undefined, marginTop: wide ? 0 : space.xs }}>
        <Txt variant="subheading" weight="bold" numberOfLines={2}>
          {t(item.title)}
        </Txt>
        <Txt variant="caption" tone="muted" numberOfLines={3} style={{ marginTop: 2 }}>
          {t(item.sub)}
        </Txt>
      </View>
      {wide ? <Glyph name="chevron.right" size={14} color={c.mutedForeground} /> : null}
    </PressableScale>
  )
}

/** The hero tile of the hub: green gradient + drifting gold light + the icon popping in on glass. */
function FeatureTile({ item }: { item: Item }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <PressableScale onPress={() => open(item.href)} scaleTo={0.975} accessibilityLabel={`${t(item.title)}. ${t(item.sub)}`} style={{ borderRadius: radius.xl, overflow: 'hidden', borderCurve: 'continuous', minHeight: 96 }}>
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <GirihPattern color="#f6dc90" opacity={0.13} size={84} />
      <Glow color="#f6dc90" size={200} opacity={0.3} style={{ right: -60, top: -70 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg }}>
        <Animated.View entering={calmPop(0, { base: 160 })}>
          <Glass variant="clear" tint="#f6dc90" pointerEvents="none" style={[{ width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' }, !liquidGlass && { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
            <Icon name={item.icon} size={38} />
          </Glass>
        </Animated.View>
        <View style={{ flex: 1 }}>
          <Txt variant="subheading" weight="bold" color="#ffffff" numberOfLines={2}>
            {t(item.title)}
          </Txt>
          <Txt variant="caption" color="rgba(255,255,255,0.8)" numberOfLines={3} style={{ marginTop: 2 }}>
            {t(item.sub)}
          </Txt>
        </View>
        <Glyph name="chevron.right" size={14} color="#f6dc90" weight="bold" />
      </View>
    </PressableScale>
  )
}
