/**
 * Long-press menu for an ayah (context-menu style sheet; tiles spring in with a short stagger)
 * and the per-ayah word-by-word sheet (tap a word to hear it).
 */
import { useState } from 'react'
import { Platform, Text, TextInput, View, ScrollView } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { calmIn } from '@/theme/motion'
import { useReader } from '@shared/lib/stores/reader'
import { useAppStore } from '@shared/lib/store'
import { MAX_NOTE_LENGTH, clampNoteDraft, getNoteText, noteLength } from '@shared/lib/notes'
import { Button, Icon, PressableScale, Skeleton, StateView, Txt, type IconName } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { uiFont, useI18n } from '@/hooks/use-i18n'
import { usePlayer } from '@/features/audio/store'
import { playWord } from '@/features/audio/word-audio'
import { copyAyah, shareAyah, toggleBookmark, useIsBookmarked } from '@/features/reader/actions'
import { useReaderUi } from '@/features/reader/ui-store'
import { openNote, useHasNote } from '@/features/reader/notes'
import { haptic } from '@/lib/haptics'
import { useWbw } from '@/features/reader/queries'
import { surahName } from '@/features/reader/format'
import type { VerseRow } from '@/data/quran-db'
import type { Tr } from '@shared/lib/i18n/t'
import { Sheet } from './sheet'
import { ShareImageView } from './share-image-view'
import { arabicStyle } from './arabic-text'

export function AyahActionsSheet() {
  const v = useReaderUi((s) => s.actions)
  const { t, n, lang } = useI18n()
  const close = () => useReaderUi.getState().set({ actions: null })
  return (
    <Sheet open={!!v} onClose={close} title={v ? `${surahName(v.s, lang)} ${n(v.s)}:${n(v.a)}` : ''} subtitle={v ? t({ en: `Juz ${v.j} · Page ${v.p}`, bn: `পারা ${n(v.j)} · পৃষ্ঠা ${n(v.p)}`, ar: `الجزء ${v.j} · صفحة ${v.p}` }) : undefined}>
      {v ? <Actions v={v} close={close} /> : <View style={{ height: 240 }} />}
    </Sheet>
  )
}

function Actions({ v, close }: { v: VerseRow; close: () => void }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const font = useReader((s) => s.arabicFont)
  const repeat = useReader((s) => s.repeatAyah)
  const saved = useIsBookmarked(v.s, v.a)
  const noted = useHasNote(v.s, v.a)
  const [mode, setMode] = useState<'grid' | 'image'>('grid')
  const key = `${v.s}:${v.a}`
  const items: { icon: IconName; label: Tr; run: () => void; later?: boolean; keepOpen?: boolean }[] = [
    { icon: 'play', label: { en: 'Play from here', bn: 'এখান থেকে শুনুন', ar: 'تشغيل من هنا' }, run: () => usePlayer.getState().playSurah(v.s, v.a) },
    {
      icon: 'repeat',
      label: { en: repeat > 1 ? `Repeat ×${repeat}` : 'Loop this ayah', bn: 'আয়াতটি বারবার', ar: 'تكرار الآية' },
      run: () => {
        const p = usePlayer.getState()
        p.playRange(v.s, v.a, v.a)
        p.setLoop(true)
      },
    },
    { icon: 'bookmark', label: saved ? { en: 'Remove bookmark', bn: 'বুকমার্ক সরান', ar: 'إزالة العلامة' } : { en: 'Bookmark', bn: 'বুকমার্ক', ar: 'حفظ' }, run: () => toggleBookmark(v.s, v.a) },
    { icon: 'note', label: noted ? { en: 'Edit note', bn: 'নোট সম্পাদনা', ar: 'تعديل الملاحظة' } : { en: 'Add note', bn: 'নোট যোগ', ar: 'أضف ملاحظة' }, run: () => openNote(v.s, v.a), later: true },
    { icon: 'copy', label: { en: 'Copy', bn: 'কপি', ar: 'نسخ' }, run: () => void copyAyah(v) },
    { icon: 'share', label: { en: 'Share', bn: 'শেয়ার', ar: 'مشاركة' }, run: () => void shareAyah(v) },
    { icon: 'sparkle', label: { en: 'Share as image', bn: 'ছবি হিসেবে শেয়ার', ar: 'مشاركة كصورة' }, run: () => setMode('image'), keepOpen: true },
    { icon: 'tafsir', label: { en: 'Tafsir', bn: 'তাফসীর', ar: 'التفسير' }, run: () => router.push({ pathname: '/tafsir/[ref]', params: { ref: key } }), later: true },
    { icon: 'word', label: { en: 'Word by word', bn: 'শব্দে শব্দে', ar: 'كلمة بكلمة' }, run: () => useReaderUi.getState().set({ words: v }), later: true },
    { icon: 'listen', label: { en: 'Open player', bn: 'প্লেয়ার', ar: 'المشغّل' }, run: () => (usePlayer.getState().queue ? router.push('/player') : usePlayer.getState().playSurah(v.s, v.a)), later: true },
  ]
  const st = arabicStyle(font, 24)
  if (mode === 'image') return <ShareImageView v={v} onBack={() => setMode('grid')} onDone={close} />
  return (
    <View style={{ paddingHorizontal: space.lg, gap: space.lg, paddingBottom: space.sm }}>
      <View style={{ marginHorizontal: space.xs, padding: space.md, borderRadius: radius.lg, backgroundColor: c.secondary }}>
        <Text style={[st, { color: c.arabic }]} numberOfLines={2} allowFontScaling={false}>
          {v.ar.trim()}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {items.map((it, i) => (
          <Animated.View key={it.icon} entering={calmIn(i, { step: 18 })} style={{ width: '25%', padding: space.xs }}>
            <PressableScale
              onPress={() => {
                if (it.keepOpen) return it.run()
                close()
                // navigation / another sheet waits for this modal to leave (iOS can't stack them)
                if (it.later) setTimeout(it.run, 360)
                else it.run()
              }}
              scaleTo={0.9}
              accessibilityLabel={t(it.label)}
              style={{ alignItems: 'center', gap: space.xs + 2, paddingVertical: space.sm, borderRadius: radius.lg }}>
              <View style={{ width: 56, height: 56, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: (it.icon === 'bookmark' && saved) || (it.icon === 'note' && noted) ? c.goldSoft : c.card, borderWidth: 1, borderColor: (it.icon === 'bookmark' && saved) || (it.icon === 'note' && noted) ? c.gold : c.border, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={it.icon} size={32} />
              </View>
              <Txt variant="micro" weight="bold" center numberOfLines={2} style={{ letterSpacing: 0 }}>
                {t(it.label)}
              </Txt>
            </PressableScale>
          </Animated.View>
        ))}
      </View>
    </View>
  )
}

export function WordsSheet() {
  const v = useReaderUi((s) => s.words)
  const { t, n, lang } = useI18n()
  const close = () => useReaderUi.getState().set({ words: null })
  return (
    <Sheet open={!!v} onClose={close} title={t({ en: 'Word by word', bn: 'শব্দে শব্দে', ar: 'كلمة بكلمة' })} subtitle={v ? `${surahName(v.s, lang)} ${n(v.s)}:${n(v.a)}` : undefined} height={0.72}>
      {v ? <Words v={v} /> : null}
    </Sheet>
  )
}

function Words({ v }: { v: VerseRow }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const font = useReader((s) => s.arabicFont)
  const wl = useReader((s) => s.wbwLang)
  const q = useWbw(v.s, wl, true)
  const words = q.data?.[`${v.s}:${v.a}`]
  const st = arabicStyle(font, 30)
  if (q.isError)
    return <StateView icon="word" title={t({ en: 'Couldn’t load the words', bn: 'শব্দগুলো লোড হয়নি', ar: 'تعذّر تحميل الكلمات' })} body={t({ en: 'Word-by-word needs an internet connection.', bn: 'শব্দে শব্দে অর্থের জন্য ইন্টারনেট দরকার।', ar: 'تحتاج هذه الميزة إلى الإنترنت.' })} action={t({ en: 'Try again', bn: 'আবার চেষ্টা', ar: 'أعد المحاولة' })} onAction={() => q.refetch()} />
  if (!words)
    return (
      <View style={{ padding: space.xl, gap: space.md }}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h={64} r={radius.lg} />
        ))}
      </View>
    )
  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.sm }}>
      {words.map((w, i) => (
        <Animated.View key={w.position} entering={calmIn(i, { step: 18, max: 8 })}>
          <PressableScale haptics="select" scaleTo={0.97} onPress={() => playWord(w.audio)} accessibilityLabel={`${w.ar}, ${w.tr ?? ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="micro" weight="bold" tone="accent">
                {w.position}
              </Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="callout" weight="bold" script={wl === 'bn' ? 'bn' : 'en'}>
                {w.tr ?? '—'}
              </Txt>
              {w.tl ? (
                <Txt variant="caption" tone="muted" script="en">
                  {w.tl}
                </Txt>
              ) : null}
            </View>
            <Text style={[st, { color: c.arabic }]} allowFontScaling={false}>
              {w.ar}
            </Text>
          </PressableScale>
        </Animated.View>
      ))}
    </ScrollView>
  )
}

/** Private note / reflection for one ayah. The sheet lifts above the keyboard; empty text deletes the note. */
export function NoteSheet() {
  const target = useReaderUi((s) => s.note)
  const { t, n, lang } = useI18n()
  const close = () => useReaderUi.getState().set({ note: null })
  return (
    <Sheet open={!!target} onClose={close} keyboardAware max={0.7} title={t({ en: 'Note', bn: 'নোট', ar: 'ملاحظة' })} subtitle={target ? `${surahName(target.s, lang)} ${n(target.s)}:${n(target.a)}` : undefined}>
      {target ? <NoteEditor key={`${target.s}:${target.a}`} s={target.s} a={target.a} close={close} /> : <View style={{ height: 200 }} />}
    </Sheet>
  )
}

function NoteEditor({ s, a, close }: { s: number; a: number; close: () => void }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const stored = useAppStore((st) => getNoteText(st, s, a))
  const [draft, setDraft] = useState(stored)
  const save = () => {
    useAppStore.getState().setAyahNote(s, a, draft)
    haptic.tap()
    close()
  }
  return (
    <View style={{ paddingHorizontal: space.lg, gap: space.md, paddingBottom: space.sm }}>
      <View style={{ padding: space.md, borderRadius: radius.lg, backgroundColor: c.secondary, borderWidth: 1, borderColor: c.border }}>
        <TextInput
          value={draft}
          // no native maxLength: it counts UTF-16 units, the counter counts code points (clampNoteDraft)
          onChangeText={(v) => setDraft(clampNoteDraft(v))}
          multiline
          autoFocus
          placeholder={t({ en: 'Write a reflection…', bn: 'আপনার ভাবনা লিখুন…', ar: 'اكتب تأملك…' })}
          placeholderTextColor={c.mutedForeground}
          selectionColor={c.primary}
          accessibilityLabel={t({ en: 'Note', bn: 'নোট', ar: 'ملاحظة' })}
          style={[{ minHeight: 110, maxHeight: 200, fontFamily: uiFont(lang, 'medium'), fontSize: 16, lineHeight: lang === 'bn' ? 25 : 23, color: c.foreground, textAlignVertical: 'top' }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
        />
        <Txt variant="micro" tone="muted" style={{ alignSelf: 'flex-end', letterSpacing: 0 }}>
          {noteLength(draft)}/{MAX_NOTE_LENGTH}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' }}>
        {stored ? (
          <Button
            kind="ghost"
            icon="trash"
            label={t({ en: 'Delete', bn: 'মুছুন', ar: 'حذف' })}
            onPress={() => {
              useAppStore.getState().setAyahNote(s, a, '')
              close()
            }}
            style={{ marginEnd: 'auto' }}
          />
        ) : null}
        <Button label={t({ en: 'Save', bn: 'সংরক্ষণ', ar: 'حفظ' })} onPress={save} disabled={draft.trim() === stored} style={{ minWidth: 110 }} />
      </View>
    </View>
  )
}
