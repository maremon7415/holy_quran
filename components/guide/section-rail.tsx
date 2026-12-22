'use client'
import { useEffect, useState } from 'react'
import type { L } from '@/data/guide/types'
import { useTx } from '@/lib/lang'
import { cn } from '@/lib/utils'

/** Contents beside the text on wide screens; marks the section being read. */
export function SectionRail({ items }: { items: { id: string; label: L }[] }) {
  const t = useTx()
  const [here, setHere] = useState(items[0]?.id)
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((x): x is HTMLElement => !!x)
    const update = () => {
      let cur = els[0]?.id
      for (const el of els) if (el.getBoundingClientRect().top < window.innerHeight * 0.35) cur = el.id
      setHere(cur)
    }
    const io = new IntersectionObserver(update, { rootMargin: '-34% 0px -65% 0px' })
    els.forEach((el) => io.observe(el))
    update()
    return () => io.disconnect()
  }, [items])
  return (
    <nav aria-label={t({ en: 'On this page', bn: 'এই পাতায়', ar: 'في هذه الصفحة' })} className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto pe-2 lg:block">
      <ol className="border-s border-border text-sm">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              aria-current={here === i.id ? 'location' : undefined}
              className={cn('-ms-px block border-s-2 py-1.5 ps-4 leading-snug transition-colors', here === i.id ? 'border-gold font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}
            >
              {t(i.label)}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
