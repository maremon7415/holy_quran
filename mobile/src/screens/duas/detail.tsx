import { useMemo } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { duaBySlug, duaCategories, duas } from '@shared/data/content/duas'
import { parseHadithSource } from '@shared/lib/hadith/source'
import { useAppStore } from '@shared/lib/store'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { Card, Glyph, Icon, PressableScale, Skeleton, StateView, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ActionPill, ArabicText, Label, Pill, enter, shareText, useCopy } from '../more/kit'
import { useRefVerses } from '../more/refs'
import { BookmarkButton } from './bookmark-button'
import { RepeatCounter } from './repeat-counter'

export function DuaDetail({ id }: { id: string }) {
  const d = duaBySlug(id)
  const { t, n, lang } = useI18n()
  const { c, shadow } = useTheme()
  const saved = useAppStore((s) => s.bookmarkedDuas.includes(id))
  const toggle = useAppStore((s) => s.toggleDuaBookmark)
  const { data: verses, isLoading } = useRefVerses(d?.refs)
  const { copied, copy } = useCopy()
  const parts = useMemo(() => (d ? parseHadithSource(d.source) : []), [d])
  if (!d) return <StateView icon="search" title={t({ en: 'Dua not found', bn: 'দোয়াটি পাওয়া যায়নি', ar: 'الدعاء غير موجود' })} action={t({ en: 'All duas', bn: 'সব দোয়া', ar: 'كل الأدعية' })} onAction={() => router.replace('/duas')} />

  const cat = duaCategories.find((x) => x.id === d.cat)
  const title = t(d.title)
  const arabic = d.ar ?? verses?.map((v) => v.ar).join(' ')
  const translit = lang === 'bn' ? (verses?.map((v) => v.bt).filter(Boolean).join(' ') || d.tl) : d.tl ?? verses?.map((v) => v.tl).filter(Boolean).join(' ')
  const meaning = d.meaning ? t(d.meaning) : verses?.map((v) => (lang === 'bn' ? v.bn ?? v.en : v.en)).filter(Boolean).join(' ')
  const count = d.count ? Number((d.count.match(/\d+/) ?? [])[0]) || 0 : 0
  const related = (d.related ?? []).map((s) => duaBySlug(s)).filter((x): x is NonNullable<typeof x> => !!x)
  const text = [title, '', arabic, translit ? `\n${translit}` : '', meaning ? `\n${meaning}` : '', `\n— ${d.source}`, `https://noorquran.io/dua/${d.slug}`].filter((x) => x !== undefined).join('\n')

  return (
    <>
      <Stack.Screen options={{ title: '', headerRight: () => <BookmarkButton saved={saved} onToggle={() => toggle(d.slug)} bare /> }} />
      <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 120, paddingTop: space.md, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={enter(0)} style={{ gap: space.sm }}>
          {cat ? <Pill label={t(cat.title)} tone="gold" icon={cat.icon as IconName} /> : null}
          <Txt variant="title" script="display" weight="bold" accessibilityRole="header">
            {title}
          </Txt>
        </Animated.View>

        <Animated.View entering={enter(1)}>
          <Card variant="plain" pad={space.xl} style={[{ gap: space.lg }, shadow(2)]}>
            {arabic ? (
              <ArabicText size={30} selectable>
                {arabic}
              </ArabicText>
            ) : isLoading ? (
              <View style={{ gap: space.sm }}>
                <Skeleton h={34} />
                <Skeleton h={34} w="70%" />
              </View>
            ) : null}
            {translit ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md }}>
                <Label>{lang === 'bn' ? t({ en: 'Pronunciation', bn: 'উচ্চারণ', ar: 'النطق' }) : t({ en: 'Transliteration', bn: 'উচ্চারণ', ar: 'النطق' })}</Label>
                <Txt variant="body" script={lang === 'bn' ? 'bn' : 'en'} tone="primary" style={{ fontStyle: lang === 'bn' ? 'normal' : 'italic' }} selectable>
                  {translit}
                </Txt>
              </View>
            ) : null}
            {meaning ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md }}>
                <Label>{t({ en: 'Meaning', bn: 'অর্থ', ar: 'المعنى' })}</Label>
                <Txt variant="body" script={lang === 'bn' ? 'bn' : 'en'} selectable>
                  {meaning}
                </Txt>
              </View>
            ) : null}
          </Card>
        </Animated.View>

        {count > 0 ? (
          <Animated.View entering={enter(2)}>
            <RepeatCounter target={count} />
          </Animated.View>
        ) : null}

        <Animated.View entering={enter(3)} style={{ flexDirection: 'row', gap: space.sm }}>
          <ActionPill glyph={copied ? 'check' : 'copy'} label={copied ? t({ en: 'Copied', bn: 'কপি হয়েছে', ar: 'تم النسخ' }) : t({ en: 'Copy', bn: 'কপি', ar: 'نسخ' })} onPress={() => copy(text)} active={copied} />
          <ActionPill glyph="share" label={t({ en: 'Share', bn: 'শেয়ার', ar: 'مشاركة' })} onPress={() => shareText(text)} />
          <ActionPill glyph={saved ? 'bookmark.fill' : 'bookmark'} label={saved ? t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'محفوظ' }) : t({ en: 'Save', bn: 'সংরক্ষণ', ar: 'حفظ' })} onPress={() => toggle(d.slug)} active={saved} />
        </Animated.View>

        <Animated.View entering={enter(4)} style={{ gap: space.md }}>
          <Block icon="clock" label={t({ en: 'When to say it', bn: 'কখন পড়বেন', ar: 'متى يقال' })}>
            {t(d.when)}
          </Block>
          {d.virtue ? (
            <Block icon="sparkle" label={t({ en: 'Virtue', bn: 'ফযীলত', ar: 'الفضل' })}>
              {t(d.virtue)}
            </Block>
          ) : null}
          <View style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.secondary, gap: space.sm, borderCurve: 'continuous' }}>
            <Label style={{ marginBottom: 0 }}>{t({ en: 'Source', bn: 'উৎস', ar: 'المصدر' })}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {parts.map((p, i) => {
                const q = p.text.match(/^Quran\s+(\d+):(\d+)/i)
                const go = p.hadith ? () => router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: p.hadith!.collection, number: String(p.hadith!.number) } }) : q ? () => router.push({ pathname: '/surah/[id]', params: { id: q[1], ayah: q[2] } }) : null
                const label = q ? `${lang === 'bn' ? getChapterLite(Number(q[1])).nameBn : getChapterLite(Number(q[1])).nameSimple} ${n(q[1])}:${n(q[2])}` : p.text
                return go ? (
                  <PressableScale key={i} onPress={go} scaleTo={0.95} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, height: 36, borderRadius: radius.pill, backgroundColor: c.card, borderWidth: 1, borderColor: c.primary }}>
                    <Glyph name="link" size={12} color={c.primary} weight="bold" />
                    <Txt variant="caption" weight="bold" tone="primary">
                      {label}
                    </Txt>
                  </PressableScale>
                ) : (
                  <Txt key={i} variant="caption" tone="muted" weight="semi" style={{ paddingVertical: 8 }}>
                    {p.text}
                  </Txt>
                )
              })}
            </View>
          </View>
        </Animated.View>

        {related.length ? (
          <Animated.View entering={enter(5)} style={{ gap: space.sm }}>
            <Label>{t({ en: 'Related duas', bn: 'সম্পর্কিত দোয়া', ar: 'أدعية ذات صلة' })}</Label>
            {related.slice(0, 5).map((r) => (
              <PressableScale key={r.slug} onPress={() => router.push({ pathname: '/duas/[id]', params: { id: r.slug } })} scaleTo={0.985} accessibilityLabel={t(r.title)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
                <Icon name="dua" size={26} />
                <Txt variant="callout" weight="semi" numberOfLines={2} style={{ flex: 1 }}>
                  {t(r.title)}
                </Txt>
                <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
              </PressableScale>
            ))}
          </Animated.View>
        ) : null}
        <Txt variant="micro" tone="muted" center>
          {t({ en: `${duas.length} duas on Noor Quran`, bn: `নূর কুরআনে ${n(duas.length)}টি দোয়া`, ar: `${duas.length} دعاءً` })}
        </Txt>
      </Animated.ScrollView>
    </>
  )
}

function Block({ icon, label, children }: { icon: IconName; label: string; children: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }}>
      <Icon name={icon} size={26} />
      <View style={{ flex: 1 }}>
        <Label>{label}</Label>
        <Txt variant="callout" selectable>
          {children}
        </Txt>
      </View>
    </View>
  )
}
