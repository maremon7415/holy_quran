'use client'
import Link from '@/lib/i18n/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { mobileTabs } from '@/lib/nav'
import { useTx } from '@/lib/lang'
import { useUi } from '@/lib/stores/ui'
import { cn } from '@/lib/utils'
import { stripLocale } from '@/lib/i18n/routes'
import { UiIcon } from '@/components/ui-icon'
import { useWhenIdle } from '@/hooks/use-when-idle'
import { useEffect } from 'react'

const loadMore = () => import('./more-drawer').then((m) => m.MoreDrawer)

export function MobileTabBar() {
  const rawPath = usePathname() ?? '/'
  const pathname = stripLocale(rawPath)
  const t = useTx()
  const moreOpen = useUi((s) => s.moreOpen)
  const setMoreOpen = useUi((s) => s.setMoreOpen)
  const More = useWhenIdle(loadMore, moreOpen)
  const immersive = useUi((s) => s.immersive)
  useEffect(() => setMoreOpen(false), [rawPath, setMoreOpen])
  const active = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href) || (href === '/quran' && (pathname.startsWith('/surah') || pathname.startsWith('/juz'))))

  return (
    <>
      <motion.nav
        initial={false}
        animate={{ y: immersive ? 120 : 0 }}
        className="fixed inset-x-3 bottom-3 z-50 lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label={t({ en: 'Primary', bn: 'প্রধান', ar: 'التنقل الرئيسي' })}
      >
        <div className="glass mx-auto flex max-w-md items-stretch justify-between rounded-[1.75rem] border p-1.5 shadow-[0_18px_40px_-18px_rgb(var(--shadow-color)/0.5)]">
          {mobileTabs.map((tab) => {
            const on = active(tab.href)
            return (
              <Link key={tab.href} href={tab.href} prefetch={null} aria-current={on ? 'page' : undefined} className="relative flex flex-1 flex-col items-center gap-0.5 rounded-3xl py-1.5 text-[10.5px] font-semibold">
                {on && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-3xl bg-accent" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <motion.span className="relative" animate={{ scale: on ? 1.08 : 1, y: on ? -1 : 0 }}><UiIcon name={tab.icon} size={26} /></motion.span>
                <span className={cn('relative', on ? 'text-foreground' : 'text-muted-foreground')}>{t(tab.label)}</span>
              </Link>
            )
          })}
          <button type="button" onClick={() => setMoreOpen(true)} className="relative flex flex-1 flex-col items-center gap-0.5 rounded-3xl py-1.5 text-[10.5px] font-semibold text-muted-foreground">
            <UiIcon name="sparkle" size={26} />
            <span>{t({ en: 'More', bn: 'আরও', ar: 'المزيد' })}</span>
          </button>
        </div>
      </motion.nav>

      {More && <More />}
    </>
  )
}
