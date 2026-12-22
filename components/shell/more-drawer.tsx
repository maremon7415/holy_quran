'use client'
import Link from '@/lib/i18n/link'
import { moreNav } from '@/lib/nav'
import { useTx } from '@/lib/lang'
import { useUi } from '@/lib/stores/ui'
import { useCloseRequest } from '@/hooks/use-close-request'
import { UiIcon } from '@/components/ui-icon'
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer'
import { ThemeSwatches } from './theme-picker'
import { LanguageToggle } from './language-toggle'

/** The "More" sheet of the bottom tab bar. */
export function MoreDrawer() {
  const t = useTx()
  const moreOpen = useUi((s) => s.moreOpen)
  const setMoreOpen = useUi((s) => s.setMoreOpen)
  useCloseRequest(moreOpen, () => setMoreOpen(false))
  return (
    <Drawer open={moreOpen} onOpenChange={setMoreOpen}>
      <DrawerContent className="max-h-[88dvh] rounded-t-[2rem]">
        <DrawerTitle className="sr-only">{t({ en: 'More', bn: 'আরও', ar: 'المزيد' })}</DrawerTitle>
        <div className="overflow-y-auto px-4 pb-10 pt-2">
          <div className="grid grid-cols-3 gap-2">
            {[{ href: '/listen', icon: 'listen', label: { en: 'Listen', bn: 'তিলাওয়াত', ar: 'استماع' } }, { href: '/topics', icon: 'topics', label: { en: 'Topics', bn: 'বিষয়', ar: 'الموضوعات' } }, ...moreNav].map((n) => (
              <Link key={n.href} href={n.href} className="flex flex-col items-center gap-2 rounded-2xl bg-surface-2 p-3 text-center text-xs font-semibold active:scale-95 transition">
                <UiIcon name={n.icon} size={40} />
                {t(n.label)}
              </Link>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between">
            <span className="text-sm font-semibold">{t({ en: 'Language', bn: 'ভাষা', ar: 'اللغة' })}</span>
            <LanguageToggle />
          </div>
          <p className="mb-2 mt-6 text-sm font-semibold">{t({ en: 'Theme', bn: 'থিম', ar: 'السمة' })}</p>
          <ThemeSwatches />
        </div>
      </DrawerContent>
    </Drawer>
  )
}
