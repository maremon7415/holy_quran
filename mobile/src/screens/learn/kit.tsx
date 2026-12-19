import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { learnHadithById } from '@shared/data/learn/hadith-sources'
import type { Recitation } from '@shared/data/learn/salah'
import { duaBySlug } from '@shared/data/content/duas'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { Glyph, Icon, PressableScale, Skeleton, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'
import { ArabicText, Label, Pill } from '../more/kit'
import { useRefVerses } from '../more/refs'

export function ScholarNote() {
  const { t } = useI18n()
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }}>
      <Icon name="info" size={24} />
      <Txt variant="caption" tone="muted" style={{ flex: 1 }}>
        {t({
          en: 'This guide follows the widely practised Hanafi method used in Bangladesh and notes where other schools differ, without saying that any is wrong. Rulings can depend on your circumstances: please consult a qualified local scholar and learn recitation from a teacher.',
          bn: 'এই লেখা বাংলাদেশে প্রচলিত হানাফী পদ্ধতি অনুসরণ করেছে এবং অন্য মাযহাবের পার্থক্য উল্লেখ করেছে, কোনোটিকে ভুল না বলে। বিধান পরিস্থিতিভেদে বদলাতে পারে: অনুগ্রহ করে স্থানীয় যোগ্য আলেমের পরামর্শ নিন এবং উস্তাদের কাছ থেকে তিলাওয়াত শিখুন।',
          ar: 'يعرض هذا الدليل الطريقة الحنفية الشائعة في بنغلاديش ويشير إلى مواضع اختلاف المذاهب الأخرى دون تخطئة أحد. وقد تختلف الأحكام بحسب الحال، فيُرجى الرجوع إلى عالم مؤهَّل وتعلّم القراءة على يد معلّم.',
        })}
      </Txt>
    </View>
  )
}

/** "Where scholars differ" call-out. */
export function DifferNote({ children }: { children: ReactNode }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <View style={{ padding: space.md, borderRadius: radius.lg, backgroundColor: c.goldSoft, gap: 2, borderCurve: 'continuous' }}>
      <Txt variant="micro" weight="bold" tone="gold" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
        {t({ en: 'Where scholars differ', bn: 'যেখানে আলেমদের মতভেদ আছে', ar: 'مواضع الاختلاف بين العلماء' })}
      </Txt>
      <Txt variant="caption">{children}</Txt>
    </View>
  )
}

/** Collapsible row with a spring-rotated chevron. */
export function Disclosure({ title, children, initiallyOpen }: { title: string; children: ReactNode; initiallyOpen?: boolean }) {
  const { c } = useTheme()
  const [open, setOpen] = useState(!!initiallyOpen)
  const r = useSharedValue(initiallyOpen ? 1 : 0)
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 90}deg` }] }))
  return (
    <Animated.View layout={LinearTransition.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness)} style={{ borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, overflow: 'hidden', borderCurve: 'continuous' }}>
      <PressableScale
        haptics="select"
        scaleTo={0.99}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        onPress={() => {
          setOpen(!open)
          r.value = withSpring(open ? 0 : 1, spring.snappy)
        }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md + 2 }}>
        <Txt variant="callout" weight="bold" style={{ flex: 1 }}>
          {title}
        </Txt>
        <Animated.View style={a}>
          <Glyph name="chevron.right" size={13} color={c.mutedForeground} />
        </Animated.View>
      </PressableScale>
      {open ? (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(100)} style={{ paddingHorizontal: space.md + 2, paddingBottom: space.md + 2, gap: space.sm }}>
          {children}
        </Animated.View>
      ) : null}
    </Animated.View>
  )
}

/** Vertical timeline step: a numbered 8-point node joined by a line. */
export function TimelineStep({ index, last, children }: { index: number; last?: boolean; children: ReactNode }) {
  const { c } = useTheme()
  const { n } = useI18n()
  return (
    <Animated.View entering={FadeInDown.springify().damping(24).delay(Math.min(index, 6) * 40)} style={{ flexDirection: 'row', gap: space.md }}>
      <View style={{ alignItems: 'center', width: 34 }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="caption" weight="bold" color={c.primaryForeground}>
            {n(index + 1)}
          </Txt>
        </View>
        {!last ? <View style={{ flex: 1, width: 2, backgroundColor: c.border, marginVertical: 4 }} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: space.xl, gap: space.sm }}>{children}</View>
    </Animated.View>
  )
}

export function RecitationCard({ r }: { r: Recitation }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  return (
    <View style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.accent, gap: space.sm, borderCurve: 'continuous' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt variant="caption" weight="bold" tone="primary">
          {t(r.title)}
        </Txt>
        {r.times ? <Pill label={t(r.times)} tone="gold" /> : null}
      </View>
      <ArabicText size={24} selectable>
        {r.ar}
      </ArabicText>
      <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'} tone="primary" selectable style={{ fontStyle: lang === 'bn' ? 'normal' : 'italic' }}>
        {lang === 'bn' ? r.bn : r.tl}
      </Txt>
      <Txt variant="caption" tone="muted" script={lang === 'bn' ? 'bn' : 'en'}>
        {t(r.meaning)}
      </Txt>
    </View>
  )
}

/** Quran ayahs for a ref list, straight from the bundled corpus. */
export function QuranRefs({ refs }: { refs: string[] }) {
  const { c } = useTheme()
  const { n, lang } = useI18n()
  const { data, isLoading } = useRefVerses(refs)
  if (isLoading) return <Skeleton h={60} r={radius.lg} />
  return (
    <View style={{ gap: space.sm }}>
      {data?.map((v) => (
        <PressableScale key={`${v.s}:${v.a}`} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(v.s), ayah: String(v.a) } })} scaleTo={0.985} accessibilityLabel={`${getChapterLite(v.s).nameSimple} ${v.s}:${v.a}`} style={{ padding: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.xs }}>
          <ArabicText size={22}>{v.ar}</ArabicText>
          {lang === 'bn' && v.bt ? (
            <Txt variant="caption" script="bn" tone="primary">
              {v.bt}
            </Txt>
          ) : null}
          <Txt variant="caption" tone="muted" script={lang === 'bn' ? 'bn' : 'en'}>
            {lang === 'bn' ? v.bn ?? v.en : v.en}
          </Txt>
          <Txt variant="micro" weight="bold" tone="gold">
            {lang === 'bn' ? getChapterLite(v.s).nameBn : getChapterLite(v.s).nameSimple} {n(v.s)}:{n(v.a)}
          </Txt>
        </PressableScale>
      ))}
    </View>
  )
}

/** Verified hadith / dua sources as tappable pills. */
export function SourceLine({ hadith, dua }: { hadith?: string[]; dua?: string | string[] }) {
  const { c } = useTheme()
  const duas = (Array.isArray(dua) ? dua : dua ? [dua] : []).map((s) => duaBySlug(s)).filter((d): d is NonNullable<typeof d> => !!d)
  const hs = (hadith ?? []).map((id) => learnHadithById(id)).filter((h): h is NonNullable<typeof h> => !!h)
  const { t } = useI18n()
  if (!hs.length && !duas.length) return null
  return (
    <View style={{ gap: space.xs }}>
      <Label style={{ marginBottom: 0 }}>{t({ en: 'Sources', bn: 'সূত্র', ar: 'المصادر' })}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {hs.filter((h, i, a) => a.findIndex((x) => x.id === h.id) === i).map((h) => (
          <PressableScale key={h.id} onPress={() => router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: h.book, number: String(h.number) } })} accessibilityLabel={h.ref} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: space.md, height: 32, borderRadius: radius.pill, borderWidth: 1, borderColor: c.primary }}>
            <Glyph name="link" size={11} color={c.primary} weight="bold" />
            <Txt variant="caption" weight="bold" tone="primary">
              {h.ref}
            </Txt>
          </PressableScale>
        ))}
        {duas.map((d) => (
          <PressableScale key={d.slug} onPress={() => router.push({ pathname: '/duas/[id]', params: { id: d.slug } })} accessibilityLabel={t(d.title)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: space.md, height: 32, borderRadius: radius.pill, backgroundColor: c.goldSoft }}>
            <Icon name="dua" size={16} />
            <Txt variant="caption" weight="bold" tone="gold" numberOfLines={1} style={{ maxWidth: 220 }}>
              {t(d.title)}
            </Txt>
          </PressableScale>
        ))}
      </View>
    </View>
  )
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Txt variant="heading" script="display" weight="semi" accessibilityRole="header" style={{ marginTop: space.xl, marginBottom: space.md }}>
      {children}
    </Txt>
  )
}

