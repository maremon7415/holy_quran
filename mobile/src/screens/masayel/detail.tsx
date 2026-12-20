import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { categoryLabel, masalaText } from '@shared/lib/content/masayel'
import { Glyph, PressableScale, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ActionPill, Label, Pill, enter, shareText, useCopy } from '../more/kit'
import { masalaById, masayel } from './data'

const SITE = 'https://noorquran.io/masayel'

export function MasalaDetail({ id }: { id: string }) {
  const m = masalaById(id)
  const { t, n, lang } = useI18n()
  const { c, shadow } = useTheme()
  const { copied, copy } = useCopy()
  const inset = useTabBarInset(120)
  if (!m) return <StateView icon="search" title={t({ en: 'Question not found', bn: 'প্রশ্নটি পাওয়া যায়নি', ar: 'السؤال غير موجود' })} action={t({ en: 'All rulings', bn: 'সব মাসায়েল', ar: 'كل المسائل' })} onAction={() => router.replace('/masayel')} />
  const primary = lang === 'bn' ? 'bn' : 'en'
  const other = primary === 'bn' ? 'en' : 'bn'
  const text = `${masalaText(m, lang)}\n\n${SITE}`
  const i = masayel.findIndex((x) => x.id === m.id)
  const go = (to: number) => router.replace({ pathname: '/masayel/[id]', params: { id: masayel[to].id } })
  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: inset + space.xl, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={enter(0)} style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <Pill label={categoryLabel(m.category, lang)} tone="gold" />
            <Pill label={`${n(i + 1)} / ${n(masayel.length)}`} tone="muted" />
          </View>
          <Txt variant="title" script={primary === 'bn' ? 'bn' : 'display'} weight="bold" accessibilityRole="header" selectable>
            {m.question[primary]}
          </Txt>
        </Animated.View>

        <Animated.View entering={enter(1)} style={[{ padding: space.xl, borderRadius: radius.xxl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.lg, borderCurve: 'continuous' }, shadow(2)]}>
          <View style={{ gap: space.xs }}>
            <Label>{t({ en: 'Answer', bn: 'উত্তর', ar: 'الجواب' })}</Label>
            <Txt variant="body" script={primary === 'bn' ? 'bn' : 'en'} selectable>
              {m.answer[primary]}
            </Txt>
          </View>
          <View style={{ gap: space.xs, borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md }}>
            <Label>{other === 'bn' ? 'বাংলা' : 'English'}</Label>
            <Txt variant="callout" tone="muted" script={other === 'bn' ? 'bn' : 'en'} selectable>
              {m.question[other]}
            </Txt>
            <Txt variant="callout" tone="muted" script={other === 'bn' ? 'bn' : 'en'} selectable>
              {m.answer[other]}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Glyph name="info" size={14} color={c.gold} />
            <Txt variant="micro" weight="bold" tone="gold" style={{ flex: 1, textTransform: 'uppercase', letterSpacing: 0.8 }}>
              {m.reference}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <ActionPill glyph={copied ? 'check' : 'copy'} label={copied ? t({ en: 'Copied', bn: 'কপি হয়েছে', ar: 'تم النسخ' }) : t({ en: 'Copy', bn: 'কপি', ar: 'نسخ' })} active={copied} onPress={() => copy(text)} />
            <ActionPill glyph="share" label={t({ en: 'Share', bn: 'শেয়ার', ar: 'مشاركة' })} onPress={() => shareText(text)} />
          </View>
        </Animated.View>

        <Txt variant="micro" tone="muted" center>
          {t({ en: 'General guidance only. Consult a qualified scholar for personal rulings.', bn: 'এটি সাধারণ নির্দেশনা। ব্যক্তিগত সিদ্ধান্তে যোগ্য আলেমের পরামর্শ নিন।', ar: 'إرشاد عام فقط. استشر عالمًا مؤهلًا في المسائل الشخصية.' })}
        </Txt>

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {i > 0 ? (
            <PressableScale haptics="select" onPress={() => go(i - 1)} accessibilityLabel={t({ en: 'Previous', bn: 'আগেরটি', ar: 'السابق' })} style={{ flex: 1, height: 46, borderRadius: radius.pill, backgroundColor: c.secondary, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
              <Glyph name="chevron.left" size={12} color={c.foreground} />
              <Txt variant="caption" weight="bold">{t({ en: 'Previous', bn: 'আগেরটি', ar: 'السابق' })}</Txt>
            </PressableScale>
          ) : <View style={{ flex: 1 }} />}
          {i < masayel.length - 1 ? (
            <PressableScale haptics="select" onPress={() => go(i + 1)} accessibilityLabel={t({ en: 'Next', bn: 'পরেরটি', ar: 'التالي' })} style={{ flex: 1, height: 46, borderRadius: radius.pill, backgroundColor: c.secondary, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
              <Txt variant="caption" weight="bold">{t({ en: 'Next', bn: 'পরেরটি', ar: 'التالي' })}</Txt>
              <Glyph name="chevron.right" size={12} color={c.foreground} />
            </PressableScale>
          ) : <View style={{ flex: 1 }} />}
        </View>
      </Animated.ScrollView>
    </>
  )
}
