import { Platform } from 'react-native'
import { Stack } from 'expo-router'
import { useDetailOptions, useNestedStackOptions } from '@/hooks/use-stack-options'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import type { Tr } from '@shared/lib/i18n/t'
export { ErrorFallback as ErrorBoundary } from '@/components/error-fallback'

/**
 * Content features (duas, names, tasbih, hadith, learn, guide, topics, zakat, ask) live on the root stack
 * so each has one URL, and are reached from the More hub and the Today quick actions.
 */
export default function ContentLayout() {
  const o = useNestedStackOptions()
  const detail = useDetailOptions()
  const { c } = useTheme()
  const { t } = useI18n()
  const title = (x: Tr) => ({ title: t(x) })
  return (
    <Stack screenOptions={o}>
      <Stack.Screen name="duas/index" options={title({ en: 'Duas', bn: 'দোয়া', ar: 'الأدعية' })} />
      <Stack.Screen name="duas/[id]" options={{ ...detail, title: '' }} />
      <Stack.Screen name="names/index" options={title({ en: '99 Names of Allah', bn: 'আল্লাহর ৯৯ নাম', ar: 'أسماء الله الحسنى' })} />
      <Stack.Screen name="names/[slug]" options={{ presentation: 'formSheet', headerShown: false, sheetGrabberVisible: true, sheetAllowedDetents: [0.7, 1], sheetCornerRadius: 28, contentStyle: { backgroundColor: c.background } }} />
      <Stack.Screen name="tasbih" options={{ headerShown: false, animation: Platform.OS === 'ios' ? 'slide_from_bottom' : 'fade_from_bottom', gestureEnabled: false }} />
      <Stack.Screen name="hadith/index" options={title({ en: 'Hadith', bn: 'হাদিস', ar: 'الحديث' })} />
      <Stack.Screen name="hadith/[collection]/index" options={{ ...detail, title: '' }} />
      <Stack.Screen name="hadith/[collection]/book/[n]" options={{ ...detail, title: '' }} />
      <Stack.Screen name="hadith/[collection]/[number]" options={{ ...detail, title: '' }} />
      <Stack.Screen name="masayel" options={title({ en: 'Masayel', bn: 'মাসায়েল', ar: 'المسائل' })} />
      <Stack.Screen name="masayel/[id]" options={{ ...detail, title: '' }} />
      <Stack.Screen name="learn/index" options={title({ en: 'Learn', bn: 'শিখুন', ar: 'تعلّم' })} />
      <Stack.Screen name="learn/salah" options={{ ...detail, ...title({ en: 'Learn salah', bn: 'নামাজ শিক্ষা', ar: 'تعلّم الصلاة' }) }} />
      <Stack.Screen name="learn/wudu" options={{ ...detail, ...title({ en: 'Wudu', bn: 'অজুর নিয়ম', ar: 'الوضوء' }) }} />
      <Stack.Screen name="learn/kalima" options={{ ...detail, ...title({ en: 'Six Kalimas', bn: 'ছয় কালিমা', ar: 'الكلمات الست' }) }} />
      <Stack.Screen name="learn/tajweed/index" options={{ ...detail, ...title({ en: 'Tajweed', bn: 'তাজবীদ', ar: 'التجويد' }) }} />
      <Stack.Screen name="learn/tajweed/[rule]" options={{ ...detail, title: '' }} />
      <Stack.Screen name="learn/arabic-alphabet/index" options={{ ...detail, ...title({ en: 'Arabic alphabet', bn: 'আরবি বর্ণমালা', ar: 'الحروف العربية' }) }} />
      <Stack.Screen name="learn/arabic-alphabet/[letter]" options={{ presentation: 'formSheet', headerShown: false, sheetGrabberVisible: true, sheetAllowedDetents: [0.62, 1], sheetCornerRadius: 28, contentStyle: { backgroundColor: c.background } }} />
      <Stack.Screen name="learn/arabic-alphabet/quiz" options={{ ...detail, ...title({ en: 'Letter quiz', bn: 'বর্ণ কুইজ', ar: 'اختبار الحروف' }) }} />
      <Stack.Screen name="guide/index" options={title({ en: 'Guide', bn: 'গাইড', ar: 'الدليل' })} />
      <Stack.Screen name="guide/[slug]" options={{ ...detail, title: '' }} />
      <Stack.Screen name="guide/steps" options={{ headerShown: false, animation: Platform.OS === 'ios' ? 'slide_from_bottom' : 'fade_from_bottom', gestureEnabled: false, scrollEdgeEffects: { top: 'hidden' } }} />
      <Stack.Screen name="guide/prophets/index" options={{ ...detail, ...title({ en: 'Prophets', bn: 'নবীগণ', ar: 'الأنبياء' }) }} />
      <Stack.Screen name="guide/prophets/[slug]" options={{ ...detail, title: '' }} />
      <Stack.Screen name="topics/index" options={title({ en: 'Topics', bn: 'বিষয়ভিত্তিক', ar: 'مواضيع' })} />
      <Stack.Screen name="topics/[slug]" options={{ ...detail, title: '' }} />
      <Stack.Screen name="zakat" options={title({ en: 'Zakat calculator', bn: 'যাকাত ক্যালকুলেটর', ar: 'حاسبة الزكاة' })} />
      <Stack.Screen name="saved" options={title({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'المحفوظات' })} />
      <Stack.Screen name="downloads" options={title({ en: 'Downloads', bn: 'ডাউনলোড', ar: 'التنزيلات' })} />
      <Stack.Screen name="events" options={title({ en: 'Islamic events', bn: 'ইসলামী দিবস', ar: 'المناسبات الإسلامية' })} />
      <Stack.Screen name="hijri" options={title({ en: 'Hijri date converter', bn: 'হিজরি তারিখ কনভার্টার', ar: 'محوّل التاريخ الهجري' })} />
      <Stack.Screen name="ramadan" options={title({ en: 'Ramadan', bn: 'রমজান', ar: 'رمضان' })} />
      <Stack.Screen name="adhkar" options={title({ en: 'Adhkar', bn: 'যিকির', ar: 'الأذكار' })} />
      <Stack.Screen name="plan" options={title({ en: 'Reading plan', bn: 'পাঠ পরিকল্পনা', ar: 'خطة القراءة' })} />
      <Stack.Screen name="worship" options={title({ en: 'My worship', bn: 'আমার আমল', ar: 'عبادتي' })} />
      <Stack.Screen name="ask" options={title({ en: 'Ask the Quran', bn: 'কুরআনে প্রশ্ন', ar: 'اسأل القرآن' })} />
    </Stack>
  )
}
