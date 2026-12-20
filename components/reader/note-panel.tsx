'use client'
import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useReaderUi } from '@/lib/reader/ui-store'
import { useAppStore } from '@/lib/store'
import { MAX_NOTE_LENGTH, clampNoteDraft, getNoteText, noteLength } from '@/lib/notes'
import { chapters } from '@/lib/quran/chapters'
import { useTx } from '@/lib/lang'
import { Panel } from './panel'

/** Private note / reflection editor for one ayah (opened from the toolbar or the "more" menu). */
export function NotePanel() {
  const key = useReaderUi((s) => s.noteKey)
  const close = () => useReaderUi.getState().openNote(null)
  const [s] = (key ?? '1:1').split(':').map(Number)
  const t = useTx()
  return (
    <Panel
      open={!!key}
      onOpenChange={(o) => !o && close()}
      title={t({ en: 'Note', bn: 'নোট', ar: 'ملاحظة' })}
      description={`${chapters[s - 1]?.nameSimple ?? ''} ${key ?? ''} · ${t({ en: 'private, synced with your account', bn: 'ব্যক্তিগত, অ্যাকাউন্টের সাথে সিঙ্ক হয়', ar: 'خاصة، تتزامن مع حسابك' })}`}
    >
      {/* keyed by ayah: opening the editor for another ayah starts a fresh draft from the stored note */}
      {key && <NoteEditor key={key} noteKey={key} close={close} />}
    </Panel>
  )
}

function NoteEditor({ noteKey, close }: { noteKey: string; close: () => void }) {
  const [s, a] = noteKey.split(':').map(Number)
  const t = useTx()
  const stored = useAppStore((st) => getNoteText(st, s, a))
  const [draft, setDraft] = useState(() => getNoteText(useAppStore.getState(), s, a))
  const len = noteLength(draft)
  const dirty = draft.trim() !== stored
  const save = () => {
    useAppStore.getState().setAyahNote(s, a, draft)
    close()
  }
  return (
    <>
      <textarea
        value={draft}
        onChange={(e) => setDraft(clampNoteDraft(e.target.value))}
        rows={6}
        autoFocus
        dir="auto"
        aria-label={t({ en: 'Note', bn: 'নোট', ar: 'ملاحظة' })}
        placeholder={t({ en: 'Write a reflection…', bn: 'আপনার ভাবনা লিখুন…', ar: 'اكتب تأملك…' })}
        className="w-full resize-y rounded-2xl border bg-background p-3 text-base outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
      />
      <div className="mt-1 text-end text-xs tabular-nums text-muted-foreground">{len} / {MAX_NOTE_LENGTH}</div>
      <div className="mt-3 flex items-center justify-between gap-2">
        {stored ? (
          <button type="button" onClick={() => { useAppStore.getState().setAyahNote(s, a, ''); close() }} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="size-4" /> {t({ en: 'Delete', bn: 'মুছুন', ar: 'حذف' })}
          </button>
        ) : <span />}
        <div className="flex gap-2">
          <button type="button" onClick={close} className="rounded-full px-4 py-2 text-sm text-muted-foreground hover:bg-accent">{t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' })}</button>
          <button type="button" onClick={save} disabled={!dirty} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition disabled:opacity-50">{t({ en: 'Save', bn: 'সংরক্ষণ', ar: 'حفظ' })}</button>
        </div>
      </div>
    </>
  )
}
