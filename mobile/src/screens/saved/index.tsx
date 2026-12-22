import { memo, useMemo, useState } from 'react'
import { Platform, TextInput, View } from 'react-native'
import { Stack, router, useIsFocused } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { filterNotes, listNotes } from '@shared/lib/notes'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { Button, Glyph, PressableScale, StateView, Txt } from '@/components/ui'
import { Segmented } from '@/components/segmented'
import { toggleBookmark } from '@/features/reader/actions'
import { openNote, shareNotes } from '@/features/reader/notes'
import { NoteSheet } from '../reader/ayah-sheet'
import { useVerse } from '@/data/queries'
import { uiFont, useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ArabicText } from '../more/kit'

type Tab = 'saved' | 'notes' | 'recent'
interface Entry {
  key: string
  s: number
  a: number
  note?: string
  /** recent entries: the surah was last read up to this ayah */
  recent?: boolean
  /** notes tab: the card shows the full note and taps open the editor */
  isNote?: boolean
}

const time = (v: Date | string | undefined) => (v ? new Date(v).getTime() || 0 : 0)

const Row = memo(function Row({ item }: { item: Entry }) {
  const { c, shadow } = useTheme()
  const { t, n, lang } = useI18n()
  const { data: v } = useVerse(item.s, item.a)
  const ch = getChapterLite(item.s)
  const name = lang === 'bn' ? ch.nameBn : lang === 'ar' ? ch.nameArabic : ch.nameSimple
  const ref = `${name} ${n(item.s)}:${n(item.a)}`
  const tl = lang === 'bn' ? v?.bn ?? v?.en : v?.en
  const open = () => router.push({ pathname: '/surah/[id]', params: { id: String(item.s), ayah: String(item.a) } })
  return (
    <View style={{ paddingHorizontal: gutter, paddingBottom: space.md }}>
      <View style={[{ borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous', overflow: 'hidden' }, shadow(1)]}>
        <PressableScale scaleTo={0.985} onPress={open} accessibilityLabel={`${ref}. ${tl ?? ''}`} style={{ padding: space.lg, paddingEnd: item.recent || item.isNote ? space.lg : 56, gap: space.sm }}>
          <Txt variant="caption" weight="bold" tone="gold" numberOfLines={1}>
            {ref}
          </Txt>
          {v ? <ArabicText size={22}>{v.ar}</ArabicText> : <View style={{ height: 44, borderRadius: radius.md, backgroundColor: c.secondary }} />}
          {tl ? (
            <Txt variant="callout" script={lang === 'bn' && v?.bn ? 'bn' : 'en'} tone="muted" numberOfLines={2}>
              {tl}
            </Txt>
          ) : null}
          {item.note && !item.isNote ? (
            <Txt variant="caption" numberOfLines={2} style={{ fontStyle: 'italic' }}>
              {item.note}
            </Txt>
          ) : null}
        </PressableScale>
        {item.isNote && item.note ? (
          <PressableScale scaleTo={0.985} onPress={() => openNote(item.s, item.a)} accessibilityLabel={t({ en: 'Edit note', bn: 'নোট সম্পাদনা', ar: 'تعديل الملاحظة' })} style={{ marginHorizontal: space.lg, marginBottom: space.lg, padding: space.md, borderRadius: radius.lg, backgroundColor: c.goldSoft }}>
            <Txt variant="callout" numberOfLines={8}>
              {item.note}
            </Txt>
          </PressableScale>
        ) : null}
        {item.recent || item.isNote ? null : (
          <PressableScale
            haptics={false}
            scaleTo={0.9}
            hitSlop={8}
            onPress={() => toggleBookmark(item.s, item.a)}
            accessibilityLabel={t({ en: `Remove bookmark ${ref}`, bn: `বুকমার্ক সরান ${ref}`, ar: `إزالة العلامة ${ref}` })}
            style={{ position: 'absolute', top: space.sm, end: space.sm, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Glyph name="bookmark.fill" size={20} color={c.gold} />
          </PressableScale>
        )}
      </View>
    </View>
  )
})

export function SavedScreen() {
  const { t } = useI18n()
  const [tab, setTab] = useState<Tab>('saved')
  const ayahs = useAppStore((s) => s.importantAyahs)
  const recents = useAppStore((s) => s.recentlyViewed)
  const ayahNotes = useAppStore((s) => s.ayahNotes)
  const focused = useIsFocused()

  const saved = useMemo<Entry[]>(() => {
    const notes = new Map(listNotes({ ayahNotes, importantAyahs: ayahs }).map((x) => [x.key, x.text]))
    return (
      [...ayahs]
        .sort((x, y) => time(y.createdAt) - time(x.createdAt))
        .map((x) => ({ key: `${x.surahNumber}:${x.ayahNumber}`, s: x.surahNumber, a: x.ayahNumber, note: notes.get(`${x.surahNumber}:${x.ayahNumber}`) })) 
    )
  }, [ayahs, ayahNotes])
  const allNotes = useMemo(() => listNotes({ ayahNotes, importantAyahs: ayahs }), [ayahNotes, ayahs])
  const [query, setQuery] = useState('')
  const noteEntries = useMemo<Entry[]>(() => filterNotes(allNotes, query).map((x) => ({ key: `n${x.key}`, s: x.surah, a: x.ayah, note: x.text, isNote: true })), [allNotes, query])
  const recent = useMemo<Entry[]>(() => recents.map((x) => ({ key: `r${x.surahNumber}`, s: x.surahNumber, a: Math.max(1, x.lastAyahRead || 1), recent: true })), [recents])
  const data = tab === 'saved' ? saved : tab === 'notes' ? noteEntries : recent
  const { c } = useTheme()
  const { lang } = useI18n()

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'المحفوظات' }) }} />
      <FlashList
        key={tab}
        data={data}
        keyExtractor={(i: Entry) => i.key}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        renderItem={({ item }: { item: Entry }) => <Row item={item} />}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: gutter, paddingTop: space.sm, paddingBottom: space.lg }}>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'saved', label: t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'المحفوظات' }) },
                { value: 'notes', label: t({ en: 'Notes', bn: 'নোট', ar: 'الملاحظات' }) },
                { value: 'recent', label: t({ en: 'Recent', bn: 'সাম্প্রতিক', ar: 'الأخيرة' }) },
              ]}
            />
            {tab === 'notes' && allNotes.length ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 44, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
                  <Glyph name="search" size={16} color={c.mutedForeground} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder={t({ en: 'Search notes', bn: 'নোট খুঁজুন', ar: 'ابحث في الملاحظات' })}
                    placeholderTextColor={c.mutedForeground}
                    selectionColor={c.primary}
                    returnKeyType="search"
                    autoCorrect={false}
                    accessibilityLabel={t({ en: 'Search notes', bn: 'নোট খুঁজুন', ar: 'ابحث في الملاحظات' })}
                    style={[{ flex: 1, fontFamily: uiFont(lang, 'medium'), fontSize: 15, color: c.foreground }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
                  />
                </View>
                <Button kind="gold" icon="share" size="sm" label={t({ en: 'Share', bn: 'শেয়ার', ar: 'مشاركة' })} onPress={() => void shareNotes(filterNotes(allNotes, query))} />
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <Animated.View entering={FadeIn.duration(200)}>
            {tab === 'notes' ? (
              <StateView
                icon="note"
                title={allNotes.length ? t({ en: 'No notes match', bn: 'কোনো নোট মেলেনি', ar: 'لا ملاحظات مطابقة' }) : t({ en: 'No notes yet', bn: 'এখনো কোনো নোট নেই', ar: 'لا ملاحظات بعد' })}
                body={allNotes.length ? t({ en: 'Try a different word or a reference like 2:255.', bn: 'অন্য শব্দ বা 2:255 এর মতো রেফারেন্স দিয়ে খুঁজুন।', ar: 'جرّب كلمة أخرى أو مرجعًا مثل 2:255.' }) : t({ en: 'Long-press an ayah and choose Add note to write a private reflection.', bn: 'কোনো আয়াতে চেপে ধরে “নোট যোগ” বেছে নিন, ব্যক্তিগত ভাবনা লিখুন।', ar: 'اضغط مطولًا على آية واختر «أضف ملاحظة» لكتابة تأمل خاص.' })}
                action={t({ en: 'Open the Quran', bn: 'কুরআন খুলুন', ar: 'افتح القرآن' })}
                onAction={() => router.navigate('/quran')}
              />
            ) : tab === 'saved' ? (
              <StateView
                icon="bookmark"
                title={t({ en: 'No saved ayahs yet', bn: 'এখনো কোনো আয়াত সংরক্ষিত নেই', ar: 'لا آيات محفوظة بعد' })}
                body={t({ en: 'Tap the bookmark on any ayah while reading and it will wait for you here.', bn: 'পড়ার সময় যেকোনো আয়াতের বুকমার্কে ট্যাপ করলে সেটি এখানে থাকবে।', ar: 'اضغط على العلامة في أي آية أثناء القراءة لتجدها هنا.' })}
                action={t({ en: 'Open the Quran', bn: 'কুরআন খুলুন', ar: 'افتح القرآن' })}
                onAction={() => router.navigate('/quran')}
              />
            ) : (
              <StateView
                icon="read"
                title={t({ en: 'Nothing read recently', bn: 'সম্প্রতি কিছু পড়া হয়নি', ar: 'لا قراءة حديثة' })}
                body={t({ en: 'Surahs you open will show up here so you can pick up where you left off.', bn: 'যে সূরাগুলো খুলবেন সেগুলো এখানে দেখাবে, যাতে যেখানে থেমেছিলেন সেখান থেকে শুরু করতে পারেন।', ar: 'ستظهر هنا السور التي تفتحها لتكمل من حيث توقفت.' })}
                action={t({ en: 'Open the Quran', bn: 'কুরআন খুলুন', ar: 'افتح القرآن' })}
                onAction={() => router.navigate('/quran')}
              />
            )}
          </Animated.View>
        }
      />
      {/* the note sheet is shared UI state: only the focused screen renders it (Saved stays mounted under a pushed Reader) */}
      {focused && <NoteSheet />}
    </View>
  )
}
