'use client'
import { BookOpenText, Bookmark, Ellipsis, Pause, Play, StickyNote } from 'lucide-react'
import type { ReactNode } from 'react'
import { Panel } from '@/components/reader/panel'
import { surahNameFor } from '@/lib/i18n/surah-name'
import { refNum } from './util'
import { useLang, useTx } from '@/lib/lang'
import { hasNote } from '@/lib/notes'
import { toggleBookmark } from '@/lib/reader/actions'
import { useReaderUi } from '@/lib/reader/ui-store'
import { useAppStore } from '@/lib/store'
import { usePlayer } from '@/lib/stores/player'
import { isBtOn, useReader } from '@/lib/stores/reader'
import { cachedPage } from './page-data'
import { pageOfAyah } from '@/lib/mushaf/layout'

function Action({ icon, label, onClick, on }: { icon: ReactNode; label: string; onClick: () => void; on?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-2xl py-2 text-xs font-semibold transition hover:bg-muted active:scale-95">
      <span className={`grid size-10 place-items-center rounded-full ${on ? 'bg-accent text-primary' : 'bg-surface-2 text-foreground/80'}`}>{icon}</span>
      <span className="max-w-full truncate">{label}</span>
    </button>
  )
}

/** What a tapped ayah opens: its translation and the reader's usual actions. */
export function AyahSheet({ k, onClose }: { k: string | null; onClose: () => void }) {
  const t = useTx()
  const lang = useLang()
  const prefs = useReader()
  const [s, a] = (k ?? '1:1').split(':').map(Number)
  const v = k ? cachedPage(pageOfAyah(s, a))?.find((x) => x.k === k) : null
  const saved = useAppStore((st) => st.importantAyahs.some((x) => x.surahNumber === s && x.ayahNumber === a))
  const noted = useAppStore((st) => hasNote(st, s, a))
  const playing = usePlayer((p) => p.currentKey === k && (p.status === 'playing' || p.status === 'loading'))
  const then = (fn: () => void) => () => { onClose(); fn() }
  const ui = useReaderUi.getState
  const bangla = v && (
    <>
      {isBtOn(prefs.showBt, lang) && v.bt && <p lang="bn" className="font-bangla leading-relaxed text-muted-foreground">{v.bt}</p>}
      {(prefs.showBn || lang === 'bn') && <p lang="bn" className="font-bangla text-[17px] leading-relaxed">{v.bn}</p>}
    </>
  )
  return (
    <Panel open={!!k} onOpenChange={(o) => !o && onClose()} title={`${surahNameFor(lang, s)} ${refNum(lang, k ?? '')}`}>
      <div className="flex gap-1 pb-4">
        <Action icon={playing ? <Pause className="size-5" /> : <Play className="size-5" />} label={playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف' }) : t({ en: 'Listen', bn: 'শুনুন', ar: 'استمع' })} onClick={then(() => (playing ? usePlayer.getState().pause() : usePlayer.getState().playSurah(s, a)))} />
        <Action icon={<BookOpenText className="size-5" />} label={t({ en: 'Tafsir', bn: 'তাফসীর', ar: 'التفسير' })} onClick={then(() => ui().openTafsir(k))} />
        <Action on={saved} icon={<Bookmark className="size-5" fill={saved ? 'currentColor' : 'none'} />} label={saved ? t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'محفوظة' }) : t({ en: 'Save', bn: 'সংরক্ষণ', ar: 'حفظ' })} onClick={() => k && toggleBookmark(k)} />
        <Action on={noted} icon={<StickyNote className="size-5" />} label={t({ en: 'Note', bn: 'নোট', ar: 'ملاحظة' })} onClick={then(() => ui().openNote(k))} />
        <Action icon={<Ellipsis className="size-5" />} label={t({ en: 'More', bn: 'আরও', ar: 'المزيد' })} onClick={then(() => ui().openMenu(k))} />
      </div>
      {v ? (
        <div className="space-y-4">
          <p lang="ar" dir="rtl" className="quran-text text-[27px] leading-[2.1]">{v.ar}</p>
          {lang === 'bn' && bangla}
          {prefs.showTl && <p lang="en" className="text-sm italic leading-relaxed text-muted-foreground">{v.tl}</p>}
          {prefs.showEn && <p lang="en" className="leading-relaxed">{prefs.enEdition === 'haleem' ? v.enH : v.en}</p>}
          {lang !== 'bn' && bangla}
        </div>
      ) : (
        <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">{t({ en: 'The translation could not be loaded. Check your connection and open the ayah again.', bn: 'অনুবাদ লোড করা যায়নি। সংযোগ দেখে আয়াতটি আবার খুলুন।', ar: 'تعذّر تحميل الترجمة. تحقق من الاتصال ثم افتح الآية مجددًا.' })}</p>
      )}
    </Panel>
  )
}
