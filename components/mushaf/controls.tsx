'use client'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { AudioLines, BookmarkCheck, BookMarked, List, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { getMushafPage, MUSHAF_PAGES, pageAyahs } from '@/lib/mushaf/layout'
import { num } from '@/lib/i18n/t'
import { useLang, useMounted, useTx } from '@/lib/lang'
import { usePlayer } from '@/lib/stores/player'
import { cn } from '@/lib/utils'
import { useMushaf } from './store'
import { pageContents } from './util'

function Btn({ label, onClick, children, on, className }: { label: string; onClick: () => void; children: ReactNode; on?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={on} className={cn('grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-muted active:scale-90', on ? 'text-gold' : 'text-foreground/80', className)}>
      {children}
    </button>
  )
}

export function MushafControls({ page, pages, onGo, onJump }: { page: number; pages: number[]; onGo: (p: number) => void; onJump: () => void }) {
  const t = useTx()
  const lang = useLang()
  const mounted = useMounted()
  const { ribbon, sound, set } = useMushaf()
  const [drag, setDrag] = useState<number | null>(null)
  const playing = usePlayer((s) => s.status === 'playing' || s.status === 'loading')
  const active = usePlayer((s) => s.status !== 'idle')
  useEffect(() => setDrag(null), [page])
  const shown = drag ?? page
  const marked = mounted && pages.includes(ribbon)
  const play = () => {
    const p = usePlayer.getState()
    if (p.status !== 'idle') return p.toggle()
    const f = pageAyahs(pages[0])[0]
    p.playSurah(f.surah, f.ayah)
  }
  const commit = () => { if (drag != null && drag !== page) onGo(drag); else setDrag(null) }

  return (
    <div className="m-controls" data-no-turn>
      <div className="w-full max-w-2xl rounded-[1.6rem] border bg-popover px-2.5 pb-1.5 pt-2 shadow-[0_18px_44px_-18px_rgb(var(--shadow-color)/0.5)] md:flex md:items-center md:gap-3 md:rounded-full md:py-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-3 px-2">
          <span className="w-9 shrink-0 text-center text-sm font-bold tabular-nums text-gold">{num(lang, shown)}</span>
          <span className="relative min-w-0 flex-1">
            {drag != null && drag !== page && (
              <span className="pointer-events-none absolute bottom-full left-1/2 mb-4 -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background shadow-lg">
                {pageContents(lang, drag)} · {t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {num(lang, getMushafPage(drag).juz)}
              </span>
            )}
            <input
              type="range"
              dir="rtl"
              min={1}
              max={MUSHAF_PAGES}
              value={shown}
              onChange={(e) => setDrag(+e.target.value)}
              onPointerUp={commit}
              onKeyUp={commit}
              onBlur={commit}
              aria-label={t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'الصفحة' })}
              aria-valuetext={`${num(lang, shown)}, ${pageContents(lang, shown)}`}
              className="m-range block"
              style={{ '--p': `${((shown - 1) / (MUSHAF_PAGES - 1)) * 100}%` } as CSSProperties}
            />
          </span>
        </div>
        <div className="flex items-center justify-between md:justify-end">
          <Btn label={t({ en: 'Go to surah, juz or page', bn: 'সূরা, পারা বা পৃষ্ঠায় যান', ar: 'انتقل إلى سورة أو جزء أو صفحة' })} onClick={onJump}><List className="size-5" /></Btn>
          <Btn
            on={marked}
            label={marked || !mounted || !ribbon ? t({ en: 'Leave the ribbon on this page', bn: 'এই পৃষ্ঠায় ফিতা রাখুন', ar: 'ضع الشريط على هذه الصفحة' }) : t({ en: `Go back to the ribbon, page ${ribbon}`, bn: `ফিতার পৃষ্ঠায় ফিরুন, ${num('bn', ribbon)}`, ar: `العودة إلى الشريط، صفحة ${ribbon}` })}
            onClick={() => (marked || !ribbon ? set({ ribbon: page }) : onGo(ribbon))}
          >
            {marked ? <BookmarkCheck className="size-5" /> : <BookMarked className="size-5" />}
          </Btn>
          {mounted && !marked && ribbon > 0 && (
            <button type="button" onClick={() => set({ ribbon: page })} className="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:border-gold/60 active:scale-95">{t({ en: 'Move ribbon here', bn: 'ফিতা এখানে আনুন', ar: 'انقل الشريط إلى هنا' })}</button>
          )}
          <Btn on={mounted && sound} label={sound ? t({ en: 'Turn page sound off', bn: 'পাতার শব্দ বন্ধ', ar: 'إيقاف صوت الورق' }) : t({ en: 'Turn page sound on', bn: 'পাতার শব্দ চালু', ar: 'تشغيل صوت الورق' })} onClick={() => set({ sound: !sound })}>
            {mounted && sound ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
          </Btn>
          <Btn className="bg-primary !text-primary-foreground hover:bg-primary/90" label={playing ? t({ en: 'Pause recitation', bn: 'তিলাওয়াত থামান', ar: 'إيقاف التلاوة' }) : t({ en: 'Recite this page', bn: 'এই পৃষ্ঠা শুনুন', ar: 'تلاوة هذه الصفحة' })} onClick={play}>
            {playing ? <Pause className="size-5" fill="currentColor" /> : active ? <AudioLines className="size-5" /> : <Play className="size-5 translate-x-px" fill="currentColor" />}
          </Btn>
        </div>
      </div>
    </div>
  )
}
