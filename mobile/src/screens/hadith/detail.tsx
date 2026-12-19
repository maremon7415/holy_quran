import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { collectionMeta, resolveCollectionSlug, type HadithLang } from '@shared/lib/hadith/collections'
import { duaSlugsForHadith } from '@shared/lib/hadith/dua-sources'
import { duaBySlug } from '@shared/data/content/duas'
import { GlassGroup, Glyph, Icon, PressableScale, Skeleton, StateView, Txt } from '@/components/ui'
import { Segmented } from '../_shared/segmented'
import { GlassIconButton } from '../_shared/glass-controls'
import { isServable } from '@/features/hadith/index-data'
import type { HadithEntry } from '@/features/hadith/model'
import { useHadith } from '@/features/hadith/queries'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ActionPill, ArabicText, Label, Pill, enter, shareText, useCopy } from '../more/kit'
import { GradePills, HadithError } from './common'

export function HadithDetail({ slug: raw, number }: { slug: string; number: number }) {
  const slug = resolveCollectionSlug(raw)?.slug
  const meta = slug ? collectionMeta(slug) : undefined
  const { t, n, lang } = useI18n()
  const { c, shadow } = useTheme()
  const q = useHadith(raw, number)
  const { copied, copy } = useCopy()
  const data = q.data
  const avail = useMemo(() => (['en', 'bn'] as HadithLang[]).filter((l) => data?.entries.some((e) => e[l])), [data])
  // the reader's language choice applies to the hadith it was made on; a new hadith starts from the default
  const [choice, setChoice] = useState<{ raw: typeof raw; lang: HadithLang } | null>(null)
  const pref = choice && choice.raw === raw ? choice.lang : null
  const setPref = (l: HadithLang) => setChoice({ raw, lang: l })
  const tr: HadithLang = pref && avail.includes(pref) ? pref : lang === 'bn' && avail.includes('bn') ? 'bn' : avail[0] ?? 'en'

  if (!slug || !meta || !isServable(slug, number)) return <StateView icon="search" title={t({ en: 'Hadith not found', bn: 'হাদিসটি পাওয়া যায়নি', ar: 'الحديث غير موجود' })} body={t({ en: `${meta ? t(meta.name) : 'This collection'} has hadith numbered 1 to ${meta?.max ?? ''}.`, bn: 'এই নম্বরে কোনো হাদিস নেই।', ar: 'لا يوجد حديث بهذا الرقم.' })} action={t({ en: 'Hadith library', bn: 'হাদিস ভান্ডার', ar: 'مكتبة الحديث' })} onAction={() => router.replace('/hadith')} />

  const go = (to: number | null) => {
    if (!to) return
    haptic.select()
    router.setParams({ number: String(to) })
  }
  const cite = `${t(meta.name)} ${number}`
  const shareOf = (e: HadithEntry) => [e.ar, e[tr], `— ${cite}${e.sub ? e.sub : ''}`, `https://noorquran.io/hadith/${slug}/${number}`].filter(Boolean).join('\n\n')
  const duas = duaSlugsForHadith(slug, number).map((s) => duaBySlug(s)).filter((d): d is NonNullable<typeof d> => !!d)

  return (
    <>
      <Stack.Screen options={{ title: cite }} />
      {q.isError ? (
        <HadithError error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <Animated.ScrollView key={`${slug}-${number}`} entering={FadeIn.duration(220)} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: 140, gap: space.lg }} showsVerticalScrollIndicator={false}>
          <Animated.View entering={enter(0)} style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', flexWrap: 'wrap' }}>
              <PressableScale onPress={() => router.push({ pathname: '/hadith/[collection]', params: { collection: slug } })} accessibilityLabel={t(meta.name)} hitSlop={6}>
                <Pill label={t(meta.name)} tone="gold" icon={meta.icon as never} />
              </PressableScale>
              <Pill label={`${t({ en: 'Hadith', bn: 'হাদিস', ar: 'حديث' })} ${n(number)}`} tone="accent" />
            </View>
            {q.isLoading ? (
              <Skeleton h={30} w="80%" />
            ) : data?.title || data?.titleBn ? (
              <Txt variant="title" script="display" weight="bold" accessibilityRole="header">
                {lang === 'bn' && data.titleBn ? data.titleBn : data.title}
              </Txt>
            ) : null}
            {data?.book ? (
              <PressableScale haptics="select" onPress={() => router.push({ pathname: '/hadith/[collection]/book/[n]', params: { collection: slug, n: String(data.book!.n) } })} accessibilityLabel={data.book.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="read" size={18} />
                <Txt variant="caption" tone="muted" weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {t({ en: 'Book', bn: 'অধ্যায়', ar: 'كتاب' })} {n(data.book.n)} · {data.book.name}
                </Txt>
                <Glyph name="chevron.right" size={10} color={c.mutedForeground} />
              </PressableScale>
            ) : null}
          </Animated.View>

          {avail.length > 1 ? <Segmented value={tr} onChange={setPref} options={avail.map((l) => ({ value: l, label: l === 'bn' ? 'বাংলা' : 'English' }))} /> : null}

          {q.isLoading ? (
            <View style={{ padding: space.xl, borderRadius: radius.xxl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md }}>
              <Skeleton h={30} />
              <Skeleton h={30} w="85%" />
              <Skeleton h={30} w="60%" />
              <View style={{ height: space.sm }} />
              <Skeleton h={16} />
              <Skeleton h={16} />
              <Skeleton h={16} w="70%" />
            </View>
          ) : (
            data?.entries.map((e, i) => (
              <Animated.View key={e.id} entering={FadeInDown.springify().damping(24).delay(i * 60)} style={[{ padding: space.xl, borderRadius: radius.xxl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.lg, borderCurve: 'continuous' }, shadow(2)]}>
                {e.sub ? <Pill label={`${number}${e.sub}`} tone="gold" /> : null}
                {e.narrator ? (
                  <Txt variant="caption" tone="muted" weight="semi">
                    {t({ en: 'Narrated by', bn: 'বর্ণনাকারী', ar: 'الراوي' })}: {e.narrator}
                  </Txt>
                ) : null}
                {e.ar ? (
                  <ArabicText size={25} selectable>
                    {e.ar}
                  </ArabicText>
                ) : null}
                {e[tr] ? (
                  <View style={{ borderTopWidth: e.ar ? 1 : 0, borderTopColor: c.border, paddingTop: e.ar ? space.md : 0 }}>
                    <Txt variant="body" script={tr === 'bn' ? 'bn' : 'en'} selectable>
                      {e[tr]}
                    </Txt>
                  </View>
                ) : (
                  <Txt variant="caption" tone="muted">
                    {t({ en: 'No translation in this language for this hadith.', bn: 'এই ভাষায় এই হাদিসের অনুবাদ নেই।', ar: 'لا توجد ترجمة بهذه اللغة.' })}
                  </Txt>
                )}
                {e.grades.length ? (
                  <View style={{ gap: space.xs }}>
                    <Label style={{ marginBottom: 0 }}>{t({ en: 'Grading', bn: 'মান', ar: 'الحكم' })}</Label>
                    <GradePills grades={e.grades} />
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <ActionPill glyph={copied ? 'check' : 'copy'} label={copied ? t({ en: 'Copied', bn: 'কপি হয়েছে', ar: 'تم النسخ' }) : t({ en: 'Copy', bn: 'কপি', ar: 'نسخ' })} active={copied} onPress={() => copy(shareOf(e))} />
                  <ActionPill glyph="share" label={t({ en: 'Share', bn: 'শেয়ার', ar: 'مشاركة' })} onPress={() => shareText(shareOf(e))} />
                </View>
                <Txt variant="micro" tone="muted">
                  {cite}
                  {e.sub}
                  {e.ref.book > 0 ? ` · ${t({ en: 'Book', bn: 'অধ্যায়', ar: 'كتاب' })} ${n(e.ref.book)}${e.ref.hadith ? `, ${t({ en: 'Hadith', bn: 'হাদিস', ar: 'حديث' })} ${n(e.ref.hadith)}` : ''}` : ''}
                </Txt>
              </Animated.View>
            ))
          )}

          {data?.failed.length ? (
            <PressableScale onPress={() => q.refetch()} accessibilityLabel={t({ en: 'Retry', bn: 'আবার চেষ্টা', ar: 'أعد' })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: c.goldSoft }}>
              <Glyph name="offline" size={15} color={c.gold} />
              <Txt variant="caption" weight="semi" tone="gold" style={{ flex: 1 }}>
                {t({ en: 'Some languages could not load. Tap to retry.', bn: 'কিছু ভাষা লোড হয়নি। আবার চেষ্টা করতে চাপুন।', ar: 'تعذّر تحميل بعض اللغات. اضغط للمحاولة.' })}
              </Txt>
            </PressableScale>
          ) : null}

          {duas.length ? (
            <View style={{ gap: space.sm }}>
              <Label>{t({ en: 'Related duas', bn: 'সম্পর্কিত দোয়া', ar: 'أدعية ذات صلة' })}</Label>
              {duas.map((d) => (
                <PressableScale key={d.slug} onPress={() => router.push({ pathname: '/duas/[id]', params: { id: d.slug } })} accessibilityLabel={t(d.title)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.accent }}>
                  <Icon name="dua" size={26} />
                  <Txt variant="callout" weight="semi" numberOfLines={2} style={{ flex: 1 }}>
                    {t(d.title)}
                  </Txt>
                </PressableScale>
              ))}
            </View>
          ) : null}
        </Animated.ScrollView>
      )}
      {data ? (
        <Animated.View entering={FadeInDown.delay(300).springify().damping(22)} pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: space.xl + space.sm, paddingHorizontal: gutter }}>
          <GlassGroup spacing={14} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <GlassIconButton onHero={false} variant="regular" icon="chevron.left" label={t({ en: 'Previous hadith', bn: 'আগের হাদিস', ar: 'الحديث السابق' })} size={52} disabled={!data.prev} onPress={() => go(data.prev)} haptics={false} color={c.primary} />
            <GlassIconButton onHero={false} variant="regular" icon="chevron.right" label={t({ en: 'Next hadith', bn: 'পরের হাদিস', ar: 'الحديث التالي' })} size={52} disabled={!data.next} onPress={() => go(data.next)} haptics={false} color={c.primary} />
          </GlassGroup>
        </Animated.View>
      ) : null}
    </>
  )
}
