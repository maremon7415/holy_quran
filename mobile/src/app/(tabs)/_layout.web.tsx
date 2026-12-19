// Web preview only (the app ships to iOS/Android; native tabs live in _layout.tsx).
// A phone-style bottom bar so web screenshots look like the device.
import { Tabs, TabList, TabTrigger, TabSlot } from 'expo-router/ui'
import { View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { useI18n } from '@/hooks/use-i18n'
import { Txt, Glyph, type GlyphName } from '@/components/ui'
import { usePathname } from 'expo-router'

const ITEMS: { name: string; href: string; icon: GlyphName; label: { en: string; bn: string; ar: string } }[] = [
  { name: '(home)', href: '/', icon: 'sun', label: { en: 'Today', bn: 'আজ', ar: 'اليوم' } },
  { name: 'quran', href: '/quran', icon: 'book', label: { en: 'Quran', bn: 'কুরআন', ar: 'القرآن' } },
  { name: 'prayer', href: '/prayer', icon: 'moon', label: { en: 'Prayer', bn: 'নামাজ', ar: 'الصلاة' } },
  { name: 'journey', href: '/journey', icon: 'flame', label: { en: 'Journey', bn: 'যাত্রা', ar: 'رحلتي' } },
  { name: 'more', href: '/more', icon: 'grid', label: { en: 'More', bn: 'আরও', ar: 'المزيد' } },
]

export default function WebTabs() {
  const { c } = useTheme()
  const { t } = useI18n()
  const path = usePathname()
  const active = (href: string) => (href === '/' ? path === '/' : path.startsWith(href))
  return (
    <Tabs>
      <TabSlot />
      <TabList style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.border, paddingBottom: 18, paddingTop: 8 }}>
        {ITEMS.map((it) => (
          <TabTrigger key={it.name} name={it.name} href={it.href as never} style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Glyph name={it.icon} size={22} color={active(it.href) ? c.primary : c.mutedForeground} />
              <Txt variant="micro" weight="bold" color={active(it.href) ? c.primary : c.mutedForeground}>
                {t(it.label)}
              </Txt>
            </View>
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  )
}
