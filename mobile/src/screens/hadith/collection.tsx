import { useDeferredValue, useMemo, useState } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { collectionMeta, resolveCollectionSlug, type HadithLang } from '@shared/lib/hadith/collections'
import { asciiDigits, detectLang } from '@shared/lib/hadith/search-utils'
import { clipText } from '@shared/lib/hadith/text'
import { Button, Glyph, NoorLoader, PressableScale, StateView, Txt } from '@/components/ui'
import { StarBadge } from '@/components/star-badge'
import { collectionIndex, isServable, type BookRow } from '@/features/hadith/index-data'
import { searchTexts, useEditionSearch } from '@/features/hadith/queries'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { Pill, SearchField, StickyBar, enter, enterItem, useStickyOffset } from '../more/kit'
import { AUTH_LABEL } from './common'

const BAR = 'bar' as const
const PANEL = 'panel' as const

export function CollectionScreen({ slug: raw }: { slug: string }) {
  const slug = resolveCollectionSlug(raw)?.slug
  const meta = slug ? collectionMeta(slug) : undefined
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q.trim())
  const idx = slug ? collectionIndex(slug) : undefined
  const asciiQ = asciiDigits(dq)
  const isNumber = /^\d{1,5}$/.test(asciiQ)
  const sLang: HadithLang = meta ? (meta.langs[detectLang(dq)] ? detectLang(dq) : 'en') : 'en'
  const { rows, load, loading, error } = useEditionSearch(slug ?? 'bukhari', sLang)
  const textMode = dq.length >= 2 && !isNumber
  const hits = useMemo(() => (rows && textMode ? searchTexts(rows, dq, sLang) : []), [rows, textMode, dq, sLang])

  const offset = useStickyOffset()
  if (!slug || !meta || !idx) return <StateView icon="search" title={t({ en: 'Collection not found', bn: 'সংকলন পাওয়া যায়নি', ar: 'المجموعة غير موجودة' })} action={t({ en: 'All collections', bn: 'সব সংকলন', ar: 'كل المجموعات' })} onAction={() => router.replace('/hadith')} />

  const header = (
    <View>
      <Animated.View entering={enter(0)} style={{ paddingHorizontal: gutter, paddingTop: space.sm, gap: space.sm }}>
        <Txt variant="title" script="display" weight="bold" accessibilityRole="header">
          {t(meta.name)}
        </Txt>
        <Txt variant="callout" tone="muted">
          {t(meta.compiler)}
          {meta.died ? ` · † ${meta.died}` : ''}
        </Txt>
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          <Pill label={`${n(idx.count)} ${t({ en: 'hadith', bn: 'হাদিস', ar: 'حديث' })}`} tone="accent" />
          <Pill label={`${n(idx.books.length)} ${t({ en: 'books', bn: 'অধ্যায়', ar: 'كتابًا' })}`} tone="accent" />
          <Pill label={t(AUTH_LABEL[meta.authenticity])} tone={meta.authenticity === 'consensus' ? 'primary' : 'muted'} />
        </View>
        <Txt variant="callout" script={lang === 'bn' ? 'bn' : lang === 'ar' ? 'ar' : 'en'}>
          {t(meta.desc)}
        </Txt>
      </Animated.View>
    </View>
  )

  const panel = (
    <View>
      {isNumber ? (
        isServable(slug, Number(asciiQ)) ? (
          <View style={{ paddingHorizontal: gutter, paddingBottom: space.sm }}>
            <PressableScale onPress={() => router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: slug, number: String(Number(asciiQ)) } })} accessibilityLabel={`${t({ en: 'Open hadith', bn: 'হাদিস খুলুন', ar: 'افتح الحديث' })} ${asciiQ}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.accent, borderWidth: 1, borderColor: c.primary }}>
              <Glyph name="arrow.right" size={16} color={c.primary} weight="bold" />
              <Txt variant="subheading" weight="bold" tone="primary">
                {t({ en: 'Open hadith', bn: 'হাদিস খুলুন', ar: 'افتح الحديث' })} {n(Number(asciiQ))}
              </Txt>
            </PressableScale>
          </View>
        ) : (
          <Txt variant="caption" tone="muted" style={{ paddingHorizontal: gutter }}>
            {t({ en: `No hadith numbered ${asciiQ} in this collection (1–${meta.max}).`, bn: `এই সংকলনে ${n(asciiQ)} নম্বর হাদিস নেই (১–${n(meta.max)})।`, ar: `لا يوجد حديث بهذا الرقم (1–${meta.max}).` })}
          </Txt>
        )
      ) : null}
      {textMode && !rows ? (
        <View style={{ marginHorizontal: gutter, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md, alignItems: 'center' }}>
          {loading ? (
            <NoorLoader size={40} label={t({ en: 'Downloading the edition…', bn: 'সংস্করণ ডাউনলোড হচ্ছে…', ar: 'جارٍ التنزيل…' })} delay={0} />
          ) : (
            <>
              <Txt variant="callout" center>
                {error
                  ? t({ en: 'The download failed. Check your connection and try again.', bn: 'ডাউনলোড ব্যর্থ হয়েছে। সংযোগ দেখে আবার চেষ্টা করুন।', ar: 'فشل التنزيل. حاول مجددًا.' })
                  : t({ en: `To search every hadith, the ${sLang === 'ar' ? 'Arabic' : sLang === 'bn' ? 'Bangla' : 'English'} text of ${t(meta.name)} is downloaded once (about ${Math.max(1, Math.round(idx.count * 0.0008 * 10) / 10)} MB) and searched on your phone.`, bn: `সব হাদিসে খুঁজতে ${t(meta.name)}-এর টেক্সট একবার ডাউনলোড হবে (প্রায় ${n(Math.max(1, Math.round(idx.count * 0.0008 * 10) / 10))} এমবি) এবং ফোনেই খোঁজা হবে।`, ar: 'سيُنزَّل النص مرة واحدة ويُبحث فيه على جهازك.' })}
              </Txt>
              <Button label={error ? t({ en: 'Try again', bn: 'আবার চেষ্টা', ar: 'أعد المحاولة' }) : t({ en: 'Download & search', bn: 'ডাউনলোড ও খুঁজুন', ar: 'نزّل وابحث' })} icon="download" onPress={() => load()} />
            </>
          )}
        </View>
      ) : null}
      {textMode && rows ? (
        <Txt variant="caption" tone="muted" style={{ paddingHorizontal: gutter, paddingBottom: space.xs }}>
          {t({ en: `${hits.length}${hits.length === 60 ? '+' : ''} results`, bn: `${n(hits.length)}${hits.length === 60 ? '+' : ''}টি ফলাফল`, ar: `${hits.length} نتيجة` })}
        </Txt>
      ) : null}
      {!textMode && !isNumber ? (
        <View accessibilityRole="header" style={{ paddingHorizontal: gutter, marginTop: space.md, marginBottom: space.sm }}>
          <Txt variant="heading" script="display" weight="semi">
            {t({ en: 'Books', bn: 'অধ্যায়সমূহ', ar: 'الكتب' })}
          </Txt>
        </View>
      ) : null}
    </View>
  )
  const bar = (
    <StickyBar>
      <SearchField bare value={q} onChangeText={setQ} placeholder={t({ en: 'Search words, or enter a hadith number', bn: 'শব্দ খুঁজুন বা হাদিস নম্বর দিন', ar: 'ابحث بكلمة أو برقم الحديث' })} />
    </StickyBar>
  )

  return (
    <>
      <Stack.Screen options={{ title: t(meta.name) }} />
      {textMode && rows ? (
        <FlashList
          data={[BAR, PANEL, ...hits] as (typeof BAR | typeof PANEL | (typeof hits)[number])[]}
          keyExtractor={(h) => (typeof h === 'string' ? h : String(h.number))}
          getItemType={(h) => (typeof h === 'string' ? h : 'hit')}
          stickyHeaderIndices={[0]}
          stickyHeaderConfig={{ offset, useNativeDriver: true }}
          ListHeaderComponent={header}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: 120 }}
          renderItem={({ item }) =>
            item === BAR ? (
              bar
            ) : item === PANEL ? (
              <View>
                {panel}
                {rows && !hits.length ? <StateView icon="search" title={t({ en: 'No hadith matched', bn: 'কোনো হাদিস মেলেনি', ar: 'لا نتائج' })} body={t({ en: 'Try fewer or different words.', bn: 'কম বা অন্য শব্দ দিয়ে চেষ্টা করুন।', ar: 'جرّب كلمات أخرى.' })} /> : null}
              </View>
            ) : (
            <View style={{ paddingHorizontal: gutter, paddingVertical: space.xs }}>
              <PressableScale onPress={() => router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: slug, number: String(item.number) } })} scaleTo={0.985} accessibilityLabel={`${t(meta.name)} ${item.number}`} style={{ padding: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.xs }}>
                <Txt variant="caption" weight="bold" tone="gold">
                  {t(meta.name)} · {n(item.number)}
                </Txt>
                <Txt variant="callout" script={sLang === 'bn' ? 'bn' : sLang === 'ar' ? 'ar' : 'en'} numberOfLines={4}>
                  {clipText(item.text, 220)}
                </Txt>
              </PressableScale>
            </View>
            )
          }
        />
      ) : (
        <FlashList
          data={(textMode || isNumber ? [BAR, PANEL] : [BAR, PANEL, ...idx.books]) as (typeof BAR | typeof PANEL | BookRow)[]}
          keyExtractor={(b) => (typeof b === 'string' ? b : String(b[0]))}
          getItemType={(b) => (typeof b === 'string' ? b : 'book')}
          stickyHeaderIndices={[0]}
          stickyHeaderConfig={{ offset, useNativeDriver: true }}
          ListHeaderComponent={header}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: 120 }}
          renderItem={({ item, index }) =>
            item === BAR ? (
              bar
            ) : item === PANEL ? (
              panel
            ) : (
            <Animated.View entering={enterItem(index, 20)}>
              <PressableScale haptics="tap" scaleTo={0.985} onPress={() => router.push({ pathname: '/hadith/[collection]/book/[n]', params: { collection: slug, n: String(item[0]) } })} accessibilityLabel={`${item[1]}, ${item[4]}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: gutter, paddingVertical: space.md }}>
                <StarBadge label={n(item[0])} />
                <View style={{ flex: 1 }}>
                  <Txt variant="callout" weight="semi" numberOfLines={2} script="en">
                    {item[1]}
                  </Txt>
                  <Txt variant="caption" tone="muted">
                    {n(item[4])} {t({ en: 'hadith', bn: 'হাদিস', ar: 'حديث' })}
                  </Txt>
                </View>
                <Glyph name="chevron.right" size={13} color={c.mutedForeground} />
              </PressableScale>
            </Animated.View>
            )
          }
          ItemSeparatorComponent={({ leadingItem }) => (typeof leadingItem === 'string' ? null : <View style={{ height: 1, backgroundColor: c.border, marginLeft: gutter + 52 }} />)}
        />
      )}
    </>
  )
}
