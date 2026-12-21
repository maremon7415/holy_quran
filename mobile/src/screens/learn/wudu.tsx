import { View } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import Svg, { Path, Circle, Rect, G } from 'react-native-svg'
import { wuduBreakers, wuduSteps, type WuduDiagram } from '@shared/data/learn/wudu'
import { Glyph, Icon, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { StepModeButton } from '../guide/step-button'
import { FeatureHero, Pill, enter } from '../more/kit'
import { DifferNote, ScholarNote, SectionTitle, TimelineStep } from './kit'

export function WuduScreen() {
  const { t, n } = useI18n()
  const { c } = useTheme()
  return (
    <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      <FeatureHero icon="hands" eyebrow={t({ en: `${wuduSteps.length} steps · diagrams`, bn: `${n(wuduSteps.length)} ধাপ · ছবিসহ`, ar: `${wuduSteps.length} خطوات` })} title={t({ en: 'How to perform wudu', bn: 'অজু করার নিয়ম', ar: 'كيفية الوضوء' })} subtitle={t({ en: 'The four obligatory acts of Quran 5:6, the sunnah steps, and what breaks wudu.', bn: 'কুরআনের ৫:৬ আয়াতের চার ফরজ, সুন্নত ধাপ ও অজু ভঙ্গের কারণ।', ar: 'الفرائض الأربع في الآية 5:6 والسنن ونواقض الوضوء.' })}>
        <StepModeButton of="learn-wudu" />
      </FeatureHero>
      <View style={{ paddingHorizontal: gutter }}>
        <SectionTitle>{t({ en: 'Steps', bn: 'ধাপসমূহ', ar: 'الخطوات' })}</SectionTitle>
        {wuduSteps.map((s, i) => (
          <TimelineStep key={s.id} index={i} last={i === wuduSteps.length - 1}>
            <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
              <View style={{ width: 76, height: 76, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
                <WuduArt id={s.id} size={62} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt variant="subheading" weight="bold" accessibilityRole="header">
                  {t(s.title)}
                </Txt>
                <View style={{ flexDirection: 'row', gap: space.xs + 2, flexWrap: 'wrap' }}>
                  <Pill label={s.kind === 'fard' ? t({ en: 'Fard', bn: 'ফরজ', ar: 'فرض' }) : t({ en: 'Sunnah', bn: 'সুন্নত', ar: 'سنة' })} tone={s.kind === 'fard' ? 'primary' : 'accent'} />
                  {s.times ? <Pill label={t({ en: `${s.times} times`, bn: `${n(s.times)} বার`, ar: `${s.times} مرات` })} tone="gold" /> : null}
                </View>
              </View>
            </View>
            <Txt variant="callout">{t(s.body)}</Txt>
            {s.tip ? <DifferNote>{t(s.tip)}</DifferNote> : null}
            {s.id === 'dua' ? (
              <PressableScale onPress={() => router.push({ pathname: '/duas/[id]', params: { id: 'dua-after-wudu' } })} accessibilityLabel={t({ en: 'Open the dua after wudu', bn: 'অজুর পরের দোয়া খুলুন', ar: 'افتح دعاء ما بعد الوضوء' })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.goldSoft }}>
                <Icon name="dua" size={26} />
                <Txt variant="callout" weight="bold" tone="gold" style={{ flex: 1 }}>
                  {t({ en: 'Read the dua after wudu', bn: 'অজুর পরের দোয়া পড়ুন', ar: 'دعاء ما بعد الوضوء' })}
                </Txt>
                <Glyph name="chevron.right" size={12} color={c.gold} />
              </PressableScale>
            ) : null}
          </TimelineStep>
        ))}

        <SectionTitle>{t({ en: 'What breaks wudu', bn: 'অজু ভঙ্গের কারণ', ar: 'نواقض الوضوء' })}</SectionTitle>
        <View style={{ gap: space.sm }}>
          {wuduBreakers.map((b, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: space.md, padding: space.md + 2, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: b.agreed ? c.border : c.gold, borderCurve: 'continuous' }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: b.agreed ? c.primary : c.goldSoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                <Glyph name={b.agreed ? 'check' : 'info'} size={11} color={b.agreed ? c.primaryForeground : c.gold} weight="bold" />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="micro" weight="bold" tone={b.agreed ? 'primary' : 'gold'} style={{ textTransform: 'uppercase' }}>
                  {b.agreed ? t({ en: 'Agreed by the schools', bn: 'সব মাযহাব একমত', ar: 'متفق عليه' }) : t({ en: 'Schools differ', bn: 'মতভেদ আছে', ar: 'مختلف فيه' })}
                </Txt>
                <Txt variant="callout">{t(b.text)}</Txt>
              </View>
            </View>
          ))}
        </View>
        <Animated.View entering={enter(1)} style={{ marginTop: space.xl }}>
          <ScholarNote />
        </Animated.View>
      </View>
    </Animated.ScrollView>
  )
}

/** Line art for each wudu step (ported from the web's wudu-diagram.tsx); gold accents, theme-coloured strokes. */
export function WuduArt({ id, size = 64 }: { id: WuduDiagram; size?: number }) {
  const { c } = useTheme()
  const ink = c.primary
  const gold = c.gold
  const drop = 'M0 -7 C4 -1 6 2 6 5 A6 6 0 0 1 -6 5 C-6 2 -4 -1 0 -7z'
  const drops = (at: [number, number][]) => (
    <>
      {at.map(([x, y], i) => (
        <Path key={i} d={drop} transform={`translate(${x} ${y}) scale(.62)`} fill={gold} stroke="none" />
      ))}
    </>
  )
  const f = { fill: ink, fillOpacity: 0.14 }
  const art: Record<WuduDiagram, React.ReactNode> = {
    niyyah: (<><Path d="M48 78 C20 58 14 40 24 29 C32 21 44 24 48 33 C52 24 64 21 72 29 C82 40 76 58 48 78z" {...f} /><Path d="M40 46 L46 52 L58 38" /><Path d="M78 14 v10 M73 19 h10 M16 74 v8 M12 78 h8" stroke={gold} /></>),
    hands: (<><Path d="M34 80 V46 a5 5 0 0 1 10 0 V34 a5 5 0 0 1 10 0 V34 a5 5 0 0 1 10 0 V44 a5 5 0 0 1 10 0 V66 C74 78 66 86 54 86 C44 86 38 84 34 80z" {...f} /><Path d="M44 46 V60 M54 34 V58 M64 34 V58" /><Path d="M26 72 H82" strokeDasharray="3 4" stroke={gold} />{drops([[22, 34], [16, 52], [84, 30]])}</>),
    mouth: (<><Path d="M18 48 C30 30 40 34 48 38 C56 34 66 30 78 48 C66 68 30 68 18 48z" {...f} /><Path d="M18 48 C34 54 62 54 78 48" /><Path d="M40 38 C44 41 52 41 56 38" />{drops([[48, 80], [70, 74], [28, 72]])}</>),
    nose: (<><Path d="M48 14 C46 34 44 46 38 60 C32 64 32 72 40 72 C44 72 46 70 48 70 C50 70 52 72 56 72 C64 72 64 64 58 60 C52 46 50 34 48 14z" {...f} /><Circle cx="41" cy="67" r="2.5" fill={ink} stroke="none" /><Circle cx="55" cy="67" r="2.5" fill={ink} stroke="none" />{drops([[24, 80], [72, 80]])}<Path d="M24 66 C30 70 34 72 36 70 M72 66 C66 70 62 72 60 70" stroke={gold} /></>),
    face: (<><Path d="M48 12 C28 12 22 32 22 50 C22 72 34 86 48 86 C62 86 74 72 74 50 C74 32 68 12 48 12z" {...f} /><Path d="M38 46 h0.01 M58 46 h0.01" strokeWidth={5} /><Path d="M40 66 C44 70 52 70 56 66" /><Path d="M22 30 H74" strokeDasharray="3 4" stroke={gold} /><Path d="M48 12 V86" strokeDasharray="3 4" stroke={gold} opacity={0.5} /><Path d="M12 52 H20 M76 52 H84 M16 48 l-4 4 l4 4 M80 48 l4 4 l-4 4" stroke={gold} /></>),
    arms: (<><Rect x="14" y="40" width="58" height="18" rx="9" {...f} /><Path d="M72 44 C78 38 84 40 84 46 V52 C84 58 78 60 72 56" /><Circle cx="22" cy="49" r="7" stroke={gold} /><Path d="M62 49 h-8 M58 45 l-4 4 l4 4" /><Path d="M22 24 V34 M14 24 V32 M30 24 V32" stroke={gold} opacity={0.6} />{drops([[38, 24], [52, 22], [46, 74], [60, 80]])}</>),
    head: (<><Path d="M48 14 C28 14 22 34 22 50 C22 70 32 82 48 82 C64 82 74 70 74 50 C74 34 68 14 48 14z" {...f} /><Path d="M26 40 C30 24 40 18 48 18 C58 18 68 24 72 40" /><Path d="M32 34 C44 26 58 26 66 34" stroke={gold} strokeDasharray="3 4" /><Path d="M30 28 C42 20 56 20 66 28 M60 24 l6 4 l-8 2" stroke={gold} /></>),
    ears: (<><Path d="M24 56 C14 40 20 20 34 18 C46 16 52 28 46 40 C42 48 38 50 38 58 C38 66 32 70 28 66" {...f} /><Path d="M72 56 C82 40 76 20 62 18 C50 16 44 28 50 40 C54 48 58 50 58 58 C58 66 64 70 68 66" {...f} /><Path d="M32 30 C38 26 42 32 38 38 M64 30 C58 26 54 32 58 38" /><Path d="M26 80 H70" strokeDasharray="3 4" stroke={gold} /></>),
    feet: (<><Path d="M26 16 C20 16 18 24 20 34 C22 48 22 60 22 66 C22 74 28 80 36 80 C44 80 44 72 42 64 C40 54 38 44 36 32 C34 22 32 16 26 16z" {...f} /><Path d="M62 16 C56 16 54 24 56 34 C58 48 58 60 58 66 C58 74 64 80 72 80 C80 80 80 72 78 64 C76 54 74 44 72 32 C70 22 68 16 62 16z" {...f} /><Circle cx="26" cy="64" r="5" stroke={gold} /><Circle cx="62" cy="64" r="5" stroke={gold} />{drops([[12, 40], [86, 44], [48, 88]])}</>),
    dua: (<><Path d="M20 58 C20 70 32 82 48 82 C64 82 76 70 76 58 L68 40 L48 52 L28 40z" {...f} /><Path d="M20 58 L28 40 M76 58 L68 40 M48 52 V70" /><Path d="M48 12 l3 8 l8 1 l-6 6 l2 9 l-7 -5 l-7 5 l2 -9 l-6 -6 l8 -1z" stroke={gold} fill={gold} fillOpacity={0.25} /></>),
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <G fill="none" stroke={ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        {art[id]}
      </G>
    </Svg>
  )
}
