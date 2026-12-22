/** "Go to": surah, juz or page. */
import { useMemo, useState } from 'react'
import { TextInput, View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { juzNameAr } from '@shared/lib/mushaf/fonts'
import { clampPage, MUSHAF_PAGES, pageOfJuz, pageOfSurah } from '@shared/lib/mushaf/layout'
import { Button, PressableScale, Txt } from '@/components/ui'
import { inputText } from '@/components/ui/text'
import { Segmented } from '@/components/segmented'
import { surahName } from '@/features/reader/format'
import { uiFont, useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { Sheet } from '../reader/sheet'

type Tab = 'surah' | 'juz' | 'page'
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
/** Bangla and Arabic digits typed on a local keyboard count as numbers */
const western = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
const JUZ = Array.from({ length: 30 }, (_, i) => i + 1)

export function JumpSheet({ open, onClose, page, onGo }: { open: boolean; onClose: () => void; page: number; onGo: (page: number) => void }) {
  const { t } = useI18n()
  return (
    <Sheet open={open} onClose={onClose} height={0.8} keyboardAware title={t({ en: 'Go to', bn: 'যান', ar: 'انتقل إلى' })}>
      {open ? (
        <Body
          page={page}
          onGo={(p) => {
            onClose()
            onGo(p)
          }}
        />
      ) : null}
    </Sheet>
  )
}

function Body({ page, onGo }: { page: number; onGo: (page: number) => void }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const [tab, setTab] = useState<Tab>('surah')
  const [q, setQ] = useState('')
  const [num, setNum] = useState('')
  const list = useMemo(() => {
    const s = norm(western(q))
    return s ? chapters.filter((x) => String(x.id) === s || [x.nameSimple, x.nameArabic, x.meaning, surahNamesBn[x.id - 1]].some((y) => y && norm(y).includes(s))) : chapters
  }, [q])
  const current = useMemo(() => chapters.findLast((x) => pageOfSurah(x.id) <= page)?.id, [page])
  const input = [{ height: 46, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, paddingHorizontal: space.lg, fontFamily: uiFont(lang, 'medium'), fontSize: 16, color: c.foreground }, inputText, { outlineStyle: 'none' } as object]
  const pageLabel = (p: number) => `${t({ en: 'p.', bn: 'পৃ.', ar: 'ص' })} ${n(p)}`
  const row = (id: number, name: string, ar: string, p: number, on: boolean) => (
    <PressableScale onPress={() => onGo(p)} haptics="select" scaleTo={0.98} accessibilityLabel={`${name}, ${pageLabel(p)}`} accessibilityState={{ selected: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 50, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: on ? c.accent : 'transparent' }}>
      <Txt variant="caption" weight="bold" tone="gold" center style={{ width: 30 }}>
        {n(id)}
      </Txt>
      <Txt variant="callout" weight="semi" numberOfLines={1} style={{ flex: 1 }}>
        {name}
      </Txt>
      <Txt variant="caption" tone="muted">
        {pageLabel(p)}
      </Txt>
      {lang === 'ar' ? null : (
        <Txt script="ar" style={{ fontFamily: 'Amiri_400Regular', fontSize: 18, lineHeight: 30, minWidth: 76, textAlign: 'right' }}>
          {ar}
        </Txt>
      )}
    </PressableScale>
  )
  return (
    <View style={{ flex: 1, paddingHorizontal: space.lg, gap: space.md }}>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'surah', label: t({ en: 'Surah', bn: 'সূরা', ar: 'السورة' }) },
          { value: 'juz', label: t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' }) },
          { value: 'page', label: t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'الصفحة' }) },
        ]}
      />
      {tab === 'surah' ? (
        <>
          <TextInput value={q} onChangeText={setQ} placeholder={t({ en: 'Surah name or number', bn: 'সূরার নাম বা নম্বর', ar: 'اسم السورة أو رقمها' })} placeholderTextColor={c.mutedForeground} selectionColor={c.primary} accessibilityLabel={t({ en: 'Find a surah', bn: 'সূরা খুঁজুন', ar: 'ابحث عن سورة' })} autoCorrect={false} style={input} />
          <View style={{ flex: 1 }}>
            <FlashList
              data={list}
              extraData={current}
              keyExtractor={(x) => String(x.id)}
              keyboardShouldPersistTaps="handled"
              initialScrollIndex={!q && current && current > 3 ? current - 3 : undefined}
              renderItem={({ item }) => row(item.id, surahName(item.id, lang), item.nameArabic, pageOfSurah(item.id), item.id === current)}
              ListEmptyComponent={
                <Txt variant="callout" tone="muted" center style={{ padding: space.xl }}>
                  {t({ en: 'No surah by that name. Try its number.', bn: 'এই নামে কোনো সূরা নেই। নম্বর দিয়ে চেষ্টা করুন।', ar: 'لا توجد سورة بهذا الاسم. جرّب رقمها.' })}
                </Txt>
              }
            />
          </View>
        </>
      ) : tab === 'juz' ? (
        <View style={{ flex: 1 }}>
          <FlashList data={JUZ} keyExtractor={String} renderItem={({ item }) => row(item, `${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${n(item)}`, juzNameAr(item), pageOfJuz(item), pageOfJuz(item) <= page && (item === 30 || pageOfJuz(item + 1) > page))} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
          <TextInput
            autoFocus
            inputMode="numeric"
            returnKeyType="go"
            value={num ? n(num) : ''}
            onChangeText={(v) => setNum(western(v).replace(/\D/g, '').slice(0, 3))}
            onSubmitEditing={() => num && onGo(clampPage(+num))}
            placeholder={`${n(1)}–${n(MUSHAF_PAGES)}`}
            placeholderTextColor={c.mutedForeground}
            selectionColor={c.primary}
            accessibilityLabel={t({ en: 'Page number', bn: 'পৃষ্ঠা নম্বর', ar: 'رقم الصفحة' })}
            style={[input, { flex: 1, textAlign: 'center', fontSize: 18 }]}
          />
          <Button label={t({ en: 'Open page', bn: 'পৃষ্ঠা খুলুন', ar: 'افتح الصفحة' })} disabled={!num} onPress={() => onGo(clampPage(+num))} />
        </View>
      )}
    </View>
  )
}
