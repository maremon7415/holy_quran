import { View } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import type { Tr } from '@shared/lib/i18n/t'
import { Glyph, Icon, PressableScale, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { enter } from './kit'

interface Item {
  icon: IconName
  title: Tr
  sub: Tr
  href: string
  /** featured items span the full row */
  wide?: boolean
}
interface Section {
  title: Tr
  items: Item[]
}

const SECTIONS: Section[] = [
  {
    title: { en: 'Quran & learning', bn: 'কুরআন ও শিক্ষা', ar: 'القرآن والتعلّم' },
    items: [
      { icon: 'sparkle', title: { en: 'Ask the Quran', bn: 'কুরআনে প্রশ্ন', ar: 'اسأل القرآن' }, sub: { en: 'Find verses by meaning, in your own words', bn: 'নিজের ভাষায় প্রশ্ন করে অর্থ অনুযায়ী আয়াত খুঁজুন', ar: 'ابحث عن الآيات بالمعنى' }, href: '/ask', wide: true },
      { icon: 'listen', title: { en: 'Listen', bn: 'শুনুন', ar: 'استمع' }, sub: { en: 'Reciters, any surah, audio that follows you', bn: 'কারী, যেকোনো সূরা ও অডিও', ar: 'القرّاء وأي سورة' }, href: '/listen', wide: true },
      { icon: 'tajweed', title: { en: 'Learn', bn: 'শিখুন', ar: 'تعلّم' }, sub: { en: 'Salah, wudu, tajweed', bn: 'নামাজ, অজু, তাজবীদ', ar: 'الصلاة والوضوء والتجويد' }, href: '/learn' },
      { icon: 'note', title: { en: 'Hadith', bn: 'হাদিস', ar: 'الحديث' }, sub: { en: 'Bukhari, Muslim & more', bn: 'বুখারী, মুসলিমসহ', ar: 'البخاري ومسلم وغيرهما' }, href: '/hadith' },
      { icon: 'topics', title: { en: 'Topics', bn: 'বিষয়ভিত্তিক', ar: 'مواضيع' }, sub: { en: 'What the Quran says about…', bn: 'কুরআন কী বলে…', ar: 'ماذا يقول القرآن عن…' }, href: '/topics' },
      { icon: 'names', title: { en: '99 Names', bn: '৯৯ নাম', ar: 'الأسماء الحسنى' }, sub: { en: 'Asma ul-Husna', bn: 'আসমাউল হুসনা', ar: 'أسماء الله' }, href: '/names' },
    ],
  },
  {
    title: { en: 'Daily worship', bn: 'দৈনন্দিন ইবাদত', ar: 'العبادة اليومية' },
    items: [
      { icon: 'dua', title: { en: 'Duas', bn: 'দোয়া', ar: 'الأدعية' }, sub: { en: 'Authentic, with sources', bn: 'উৎসসহ সহীহ দোয়া', ar: 'أدعية موثّقة' }, href: '/duas' },
      { icon: 'tasbih', title: { en: 'Tasbih', bn: 'তাসবিহ', ar: 'التسبيح' }, sub: { en: 'Digital counter', bn: 'ডিজিটাল কাউন্টার', ar: 'عدّاد التسبيح' }, href: '/tasbih' },
      { icon: 'calendar', title: { en: 'Prayer calendar', bn: 'নামাজের ক্যালেন্ডার', ar: 'تقويم الصلاة' }, sub: { en: 'Month at a glance', bn: 'পুরো মাসের সময়', ar: 'الشهر بنظرة' }, href: '/prayer/calendar' },
      { icon: 'qibla', title: { en: 'Qibla', bn: 'কিবলা', ar: 'القبلة' }, sub: { en: 'Live compass', bn: 'লাইভ কম্পাস', ar: 'بوصلة مباشرة' }, href: '/qibla' },
    ],
  },
  {
    title: { en: 'Tools', bn: 'টুলস', ar: 'أدوات' },
    items: [{ icon: 'chart', title: { en: 'Zakat calculator', bn: 'যাকাত ক্যালকুলেটর', ar: 'حاسبة الزكاة' }, sub: { en: 'Nisab and the amount due, in your currency', bn: 'নিসাব ও প্রদেয় যাকাতের হিসাব', ar: 'النصاب ومقدار الزكاة' }, href: '/zakat', wide: true }],
  },
  {
    title: { en: 'App', bn: 'অ্যাপ', ar: 'التطبيق' },
    items: [{ icon: 'settings', title: { en: 'Settings', bn: 'সেটিংস', ar: 'الإعدادات' }, sub: { en: 'Language, theme, reader, sync', bn: 'ভাষা, থিম, রিডার, সিঙ্ক', ar: 'اللغة والمظهر والمزامنة' }, href: '/settings', wide: true }],
  },
]

export function MoreScreen() {
  const { t } = useI18n()
  let k = 0
  return (
    <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 130, paddingTop: space.sm }} showsVerticalScrollIndicator={false}>
      {SECTIONS.map((s) => (
        <View key={s.title.en}>
          <Animated.View entering={enter(k++)} accessibilityRole="header" style={{ paddingHorizontal: gutter, marginTop: space.xl, marginBottom: space.md }}>
            <Txt variant="heading" script="display" weight="semi">
              {t(s.title)}
            </Txt>
          </Animated.View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: gutter - space.xs }}>
            {s.items.map((it) => (
              <Animated.View key={it.href} entering={enter(k++, 34)} style={{ width: it.wide ? '100%' : '50%', padding: space.xs }}>
                <Tile item={it} />
              </Animated.View>
            ))}
          </View>
        </View>
      ))}
    </Animated.ScrollView>
  )
}

function Tile({ item }: { item: Item }) {
  const { c, shadow } = useTheme()
  const { t } = useI18n()
  const wide = !!item.wide
  return (
    <PressableScale
      onPress={() => router.push(item.href as never)}
      scaleTo={0.97}
      accessibilityLabel={`${t(item.title)}. ${t(item.sub)}`}
      style={[{ minHeight: wide ? 84 : 128, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, padding: space.lg, borderCurve: 'continuous', flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', gap: wide ? space.md : space.sm }, shadow(1)]}>
      <View style={{ width: 52, height: 52, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
        <Icon name={item.icon} size={36} />
      </View>
      <View style={{ flex: wide ? 1 : undefined, marginTop: wide ? 0 : space.xs }}>
        <Txt variant="subheading" weight="bold" numberOfLines={1}>
          {t(item.title)}
        </Txt>
        <Txt variant="caption" tone="muted" numberOfLines={wide ? 2 : 2} style={{ marginTop: 2 }}>
          {t(item.sub)}
        </Txt>
      </View>
      {wide ? <Glyph name="chevron.right" size={14} color={c.mutedForeground} /> : null}
    </PressableScale>
  )
}
