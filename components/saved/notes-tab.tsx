'use client'
import { useMemo, useState } from 'react'
import Link from '@/lib/i18n/link'
import { motion } from 'framer-motion'
import { Copy, Download, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useLang, useTx } from '@/lib/lang'
import { MAX_NOTE_LENGTH, filterNotes, noteLength, notesToMarkdown, notesToText, type NoteEntry } from '@/lib/notes'
import { chapters, readerHref, surahNamesBn } from '@/lib/quran/chapters'
import { UiIcon } from '@/components/ui-icon'

/** Notes section of the Saved view: search, inline edit / delete, export as Markdown or plain text. */
export function NotesTab({ notes }: { notes: NoteEntry[] }) {
  const t = useTx()
  const lang = useLang()
  const setAyahNote = useAppStore((s) => s.setAyahNote)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const shown = useMemo(() => filterNotes(notes, q), [notes, q])
  const sName = (id: number) => (lang === 'bn' ? surahNamesBn[id - 1] : lang === 'ar' ? chapters[id - 1]?.nameArabic : chapters[id - 1]?.nameSimple) ?? `Surah ${id}`
  const opts = () => ({ surahName: (n: number) => chapters[n - 1]?.nameSimple ?? `Surah ${n}`, title: t({ en: 'My Quran notes', bn: 'আমার কুরআন নোট', ar: 'ملاحظاتي على القرآن' }), date: new Date().toISOString().slice(0, 10) })

  const download = (kind: 'md' | 'txt') => {
    const body = kind === 'md' ? notesToMarkdown(shown, opts()) : notesToText(shown, opts())
    const url = URL.createObjectURL(new Blob([body], { type: kind === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `quran-notes.${kind}`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(notesToMarkdown(shown, opts()))
      toast.success(t({ en: 'Notes copied', bn: 'নোট কপি হয়েছে', ar: 'تم نسخ الملاحظات' }))
    } catch {
      toast.error(t({ en: 'Copy failed', bn: 'কপি করা যায়নি', ar: 'تعذّر النسخ' }))
    }
  }

  if (!notes.length)
    return (
      <div className="card-soft relative overflow-hidden p-10 text-center">
        <UiIcon name="note" size={80} className="mx-auto" />
        <h3 className="mt-4 font-display text-xl font-semibold">{t({ en: 'No notes yet', bn: 'এখনো কোনো নোট নেই', ar: 'لا توجد ملاحظات بعد' })}</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{t({ en: 'Tap the note icon on any ayah while reading to write a private reflection.', bn: 'পড়ার সময় যেকোনো আয়াতে নোট আইকনে ট্যাপ করে ব্যক্তিগত ভাবনা লিখুন।', ar: 'اضغط أيقونة الملاحظة عند أي آية لكتابة تأمل خاص.' })}</p>
        <Link href="/quran" className="mt-5 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">{t({ en: 'Open the Quran', bn: 'কুরআন খুলুন', ar: 'افتح المصحف' })}</Link>
      </div>
    )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t({ en: 'Search notes', bn: 'নোট খুঁজুন', ar: 'ابحث في الملاحظات' })} placeholder={t({ en: 'Search notes…', bn: 'নোট খুঁজুন…', ar: 'ابحث في الملاحظات…' })} className="h-11 w-full rounded-full border bg-card ps-9 pe-4 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20" />
        </label>
        <button type="button" onClick={() => download('md')} className="inline-flex h-11 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium transition hover:border-primary/40 active:scale-95"><Download className="size-4" /> Markdown</button>
        <button type="button" onClick={() => download('txt')} className="inline-flex h-11 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium transition hover:border-primary/40 active:scale-95"><Download className="size-4" /> {t({ en: 'Text', bn: 'টেক্সট', ar: 'نص' })}</button>
        <button type="button" onClick={copy} aria-label={t({ en: 'Copy all as Markdown', bn: 'মার্কডাউনে সব কপি', ar: 'نسخ الكل بصيغة Markdown' })} className="grid size-11 place-items-center rounded-full border bg-card transition hover:border-primary/40 active:scale-95"><Copy className="size-4" /></button>
      </div>
      {!shown.length && <p className="py-8 text-center text-sm text-muted-foreground">{t({ en: 'No notes match your search.', bn: 'কোনো নোট মেলেনি।', ar: 'لا توجد ملاحظات مطابقة.' })}</p>}
      {shown.map((n) => (
        <motion.article layout key={n.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card-soft p-5">
          <div className="flex items-center justify-between gap-3">
            <Link href={readerHref(n.surah, n.ayah)} className="rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold transition hover:opacity-80">{sName(n.surah)} · {n.key}</Link>
            <button type="button" aria-label={t({ en: 'Delete note', bn: 'নোট মুছুন', ar: 'حذف الملاحظة' })} onClick={() => setAyahNote(n.surah, n.ayah, '')} className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-4" /></button>
          </div>
          {editing === n.key ? (
            <div className="mt-3">
              <textarea autoFocus value={draft} maxLength={MAX_NOTE_LENGTH} dir="auto" onChange={(e) => setDraft(e.target.value)} rows={4} className="w-full rounded-2xl border bg-background p-3 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20" />
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-xs tabular-nums text-muted-foreground">{noteLength(draft)} / {MAX_NOTE_LENGTH}</span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setEditing(null)} className="rounded-full px-4 py-2 text-sm text-muted-foreground hover:bg-accent">{t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' })}</button>
                  <button type="button" onClick={() => { setAyahNote(n.surah, n.ayah, draft); setEditing(null) }} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{t({ en: 'Save', bn: 'সংরক্ষণ', ar: 'حفظ' })}</button>
                </div>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => { setEditing(n.key); setDraft(n.text) }} aria-label={t({ en: 'Edit note', bn: 'নোট সম্পাদনা', ar: 'تعديل الملاحظة' })} className="mt-3 block w-full whitespace-pre-wrap rounded-2xl bg-gold-soft/60 p-3 text-start text-sm" dir="auto">{n.text}</button>
          )}
        </motion.article>
      ))}
    </div>
  )
}
