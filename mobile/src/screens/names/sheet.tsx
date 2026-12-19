import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import { asmaBySlug, asmaUlHusna } from '@shared/data/content/asma-ul-husna'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { GirihPattern, Glyph, IconButton, PressableScale, Skeleton, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ActionPill, ArabicText, DisplayArabic, Label, Pill, enter, shareText, useCopy } from '../more/kit'
import { useRefVerses } from '../more/refs'

export function NameSheet({ slug }: { slug: string }) {
  const a = asmaBySlug(slug)
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const { copied, copy } = useCopy()
  const { data: verses, isLoading } = useRefVerses(a ? [a.ref] : undefined)
  if (!a) return <StateView icon="search" title={t({ en: 'Name not found', bn: 'নামটি পাওয়া যায়নি', ar: 'الاسم غير موجود' })} />
  const [s, ayah] = a.ref.split(':').map((x) => Number(x.split('-')[0]))
  const ch = getChapterLite(s)
  const idx = a.n - 1
  const go = (d: number) => router.setParams({ slug: asmaUlHusna[(idx + d + 99) % 99].slug })
  const exp = lang === 'bn' ? a.expBn : a.expEn
  const text = `${a.ar} — ${a.tl}\n${lang === 'bn' ? a.bn : a.en}\n\n${exp}\n\nhttps://noorquran.io/names-of-allah/${a.slug}`
  return (
    <Animated.ScrollView key={a.slug} entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
      <View style={{ overflow: 'hidden', alignItems: 'center', paddingTop: space.xxl + space.sm, paddingBottom: space.xl, paddingHorizontal: gutter }}>
        <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <GirihPattern color="#f6dc90" opacity={0.15} size={90} />
        <Txt variant="micro" weight="bold" color="#f6dc90" style={{ letterSpacing: 1.4 }}>
          {n(a.n)} / {n(99)}
        </Txt>
        <Animated.View entering={FadeInDown.springify().damping(14).stiffness(180)}>
          <DisplayArabic size={74} color="#fff7dc" style={{ marginTop: space.xl }}>
            {a.ar}
          </DisplayArabic>
        </Animated.View>
        <Txt variant="heading" script="display" weight="bold" color="#ffffff" center>
          {lang === 'bn' ? a.tlBn : a.tl}
        </Txt>
        <Txt variant="body" color="rgba(255,255,255,0.85)" center style={{ marginTop: 2 }}>
          {lang === 'bn' ? a.bn : lang === 'ar' && a.meaningAr ? a.meaningAr : a.en}
        </Txt>
        <View style={{ position: 'absolute', left: space.md, top: space.md }}>
          <IconButton icon="chevron.left" label={t({ en: 'Previous name', bn: 'আগের নাম', ar: 'الاسم السابق' })} tone="soft" size={38} onPress={() => go(-1)} style={{ backgroundColor: 'rgba(255,255,255,0.16)' }} />
        </View>
        <View style={{ position: 'absolute', right: space.md, top: space.md }}>
          <IconButton icon="chevron.right" label={t({ en: 'Next name', bn: 'পরের নাম', ar: 'الاسم التالي' })} tone="soft" size={38} onPress={() => go(1)} style={{ backgroundColor: 'rgba(255,255,255,0.16)' }} />
        </View>
      </View>
      <Animated.View entering={enter(1)} style={{ padding: gutter, gap: space.lg }}>
        <View>
          <Label>{t({ en: 'What it means', bn: 'এর অর্থ', ar: 'معناه' })}</Label>
          <Txt variant="body" script={lang === 'bn' ? 'bn' : 'en'} selectable>
            {exp}
          </Txt>
        </View>
        <View style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm, borderCurve: 'continuous' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pill tone="gold" label={a.attr ? t({ en: 'Attribute in the Quran', bn: 'কুরআনে এই গুণ', ar: 'الصفة في القرآن' }) : t({ en: 'In the Quran', bn: 'কুরআনে', ar: 'في القرآن' })} />
            <PressableScale hitSlop={8} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(s), ayah: String(ayah) } })} accessibilityLabel={t({ en: 'Read in context', bn: 'প্রসঙ্গসহ পড়ুন', ar: 'اقرأ في السياق' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Txt variant="caption" weight="bold" tone="primary">
                {lang === 'bn' ? ch.nameBn : ch.nameSimple} {n(a.ref)}
              </Txt>
              <Glyph name="chevron.right" size={11} color={c.primary} />
            </PressableScale>
          </View>
          {verses?.length ? (
            <>
              <ArabicText size={24} style={{ lineHeight: 52 }}>
                {verses.map((v) => v.ar).join(' ')}
              </ArabicText>
              <Txt variant="callout" tone="muted" script={lang === 'bn' ? 'bn' : 'en'} numberOfLines={5}>
                {verses.map((v) => (lang === 'bn' ? v.bn ?? v.en : v.en)).join(' ')}
              </Txt>
            </>
          ) : isLoading ? (
            <View style={{ gap: space.sm }}>
              <Skeleton h={30} />
              <Skeleton h={14} w="80%" />
            </View>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <ActionPill glyph={copied ? 'check' : 'copy'} label={copied ? t({ en: 'Copied', bn: 'কপি হয়েছে', ar: 'تم النسخ' }) : t({ en: 'Copy', bn: 'কপি', ar: 'نسخ' })} active={copied} onPress={() => copy(text)} />
          <ActionPill glyph="share" label={t({ en: 'Share', bn: 'শেয়ার', ar: 'مشاركة' })} onPress={() => shareText(text)} />
        </View>
      </Animated.View>
    </Animated.ScrollView>
  )
}
