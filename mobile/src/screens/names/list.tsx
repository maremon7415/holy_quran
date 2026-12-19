import { memo, useDeferredValue, useMemo, useState } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { LinearGradient } from 'expo-linear-gradient'
import { asmaUlHusna } from '@shared/data/content/asma-ul-husna'
import type { AsmaName } from '@shared/data/content/types'
import { GirihPattern, PressableScale, StateView, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { DisplayArabic, SearchField, enter } from '../more/kit'

const GAP = space.sm + 2
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u2019'-]/g, '')

export function NamesScreen() {
  const { t, n, lang } = useI18n()
  const [q, setQ] = useState('')
  const dq = useDeferredValue(norm(q.trim()))
  const { width } = useWindowDimensions()
  const cols = width >= 700 ? 4 : 3
  const cell = (Math.min(width, 900) - gutter * 2 - GAP * (cols - 1)) / cols

  const rows = useMemo(() => {
    if (!dq) return asmaUlHusna
    const asciiN = dq.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    return asmaUlHusna.filter((a) => String(a.n) === asciiN || norm(`${a.tl} ${a.tlBn} ${a.en} ${a.bn} ${a.ar}`).includes(dq))
  }, [dq])

  const dayIndex = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 864e5) % 99
  const today = asmaUlHusna[dayIndex]

  return (
    <FlashList
      data={rows}
      numColumns={cols}
      keyExtractor={(a) => a.slug}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingHorizontal: gutter - GAP / 2, paddingBottom: 120 }}
      ListHeaderComponent={
        <View style={{ paddingHorizontal: GAP / 2 }}>
          {!dq ? <NameOfDay a={today} /> : null}
          <SearchField style={{ marginTop: space.lg, marginBottom: space.md }} value={q} onChangeText={setQ} placeholder={t({ en: 'Search a name or meaning', bn: 'নাম বা অর্থ খুঁজুন', ar: 'ابحث عن اسم' })} />
        </View>
      }
      ListEmptyComponent={<StateView icon="search" title={t({ en: 'No matching name', bn: 'কোনো নাম মেলেনি', ar: 'لا نتائج' })} action={t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })} onAction={() => setQ('')} />}
      renderItem={({ item, index }) => <NameCard a={item} i={index} size={cell} lang={lang} num={n(item.n)} />}
    />
  )
}

function NameOfDay({ a }: { a: AsmaName }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  return (
    <Animated.View entering={enter(0)}>
      <PressableScale scaleTo={0.985} onPress={() => router.push({ pathname: '/names/[slug]', params: { slug: a.slug } })} accessibilityLabel={`${t({ en: 'Name of the day', bn: 'আজকের নাম', ar: 'اسم اليوم' })}: ${a.tl}`} style={{ borderRadius: radius.xxl, overflow: 'hidden', borderCurve: 'continuous', marginTop: space.sm }}>
        <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <GirihPattern color="#f6dc90" opacity={0.15} size={90} />
        <View style={{ padding: space.xl, alignItems: 'center', gap: 2 }}>
          <Txt variant="micro" weight="bold" color="#f6dc90" style={{ textTransform: 'uppercase', letterSpacing: 1.4 }}>
            {t({ en: 'Name of the day', bn: 'আজকের নাম', ar: 'اسم اليوم' })} · {n(a.n)}/{n(99)}
          </Txt>
          <DisplayArabic size={58} color="#fff7dc">
            {a.ar}
          </DisplayArabic>
          <Txt variant="subheading" weight="bold" color="#ffffff">
            {lang === 'bn' ? a.tlBn : a.tl}
          </Txt>
          <Txt variant="callout" color="rgba(255,255,255,0.8)" center>
            {lang === 'bn' ? a.bn : a.en}
          </Txt>
        </View>
      </PressableScale>
    </Animated.View>
  )
}

const NameCard = memo(function NameCard({ a, i, size, lang, num }: { a: AsmaName; i: number; size: number; lang: string; num: string }) {
  const { c } = useTheme()
  return (
    <View style={{ width: size + GAP, padding: GAP / 2 }}>
      <Animated.View entering={ZoomIn.springify().damping(spring.bouncy.damping).stiffness(spring.bouncy.stiffness).delay(stagger(i % 18, 22))}>
        <PressableScale
          onPress={() => router.push({ pathname: '/names/[slug]', params: { slug: a.slug } })}
          scaleTo={0.94}
          accessibilityLabel={`${num}. ${a.tl}. ${lang === 'bn' ? a.bn : a.en}`}
          style={{ height: size * 1.28, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.sm + 2, paddingHorizontal: space.xs + 2, borderCurve: 'continuous' }}>
          <Txt variant="micro" weight="bold" tone="gold" style={{ fontVariant: ['tabular-nums'] }}>
            {num}
          </Txt>
          <DisplayArabic size={size > 120 ? 34 : 29} style={{ marginVertical: -10 }}>
            {a.ar}
          </DisplayArabic>
          <View style={{ alignItems: 'center' }}>
            <Txt variant="caption" weight="bold" numberOfLines={1} center>
              {lang === 'bn' ? a.tlBn : a.tl}
            </Txt>
            <Txt variant="micro" tone="muted" numberOfLines={1} center style={{ letterSpacing: 0 }}>
              {lang === 'bn' ? a.bn : a.en}
            </Txt>
          </View>
        </PressableScale>
      </Animated.View>
    </View>
  )
})
