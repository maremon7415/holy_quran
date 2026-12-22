import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Glyph, Icon, PressableScale, Txt, type IconName } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { Copy, Say, type L } from './copy'

/** Inset group, like a native settings list. */
export function Group({ children }: { children: ReactNode }) {
  const { c, shadow } = useTheme()
  return <View style={[{ marginHorizontal: gutter, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border }, shadow(1)]}>{children}</View>
}

/** One line of a group: icon, title, a line under it. */
export function LinkRow({ icon, name, over, blurb, first, trailing, onPress }: { icon: string; name: L; /** small line above the title */ over?: L; blurb?: L; first?: boolean; trailing?: ReactNode; onPress: () => void }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <PressableScale scaleTo={0.985} onPress={onPress} accessibilityLabel={[over, name, blurb].filter((x): x is L => !!x).map((x) => t(x)).join('. ')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md + 2, paddingStart: space.lg }}>
      <Icon name={icon as IconName} size={32} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingVertical: space.md, paddingEnd: space.lg, borderTopWidth: first ? 0 : 1, borderTopColor: c.border }}>
        <View style={{ flex: 1, gap: 1 }}>
          {over ? <Say v={over} variant="caption" weight="semi" tone="gold" /> : null}
          <Say v={name} variant="callout" weight="bold" />
          {blurb ? <Say v={blurb} variant="caption" tone="muted" /> : null}
        </View>
        {trailing}
        <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
      </View>
    </PressableScale>
  )
}

/** Quiet reminder at the end of every guide and story; same words as the website. */
export function GuideNote() {
  const { c } = useTheme()
  return (
    <View style={{ marginHorizontal: gutter, marginTop: space.xxxl, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: c.border }}>
      <Copy
        d={-3}
        tone="muted"
        v={{
          en: 'This is a summary, not a fatwa. The Hanafi position comes first because most of our readers follow it; the other schools are equally respected. For your own case, ask a qualified scholar near you.',
          bn: 'এটি সারসংক্ষেপ, ফতোয়া নয়। আমাদের অধিকাংশ পাঠক হানাফী বলে সেই মত আগে দেওয়া হয়েছে; অন্য মাযহাবও সমান সম্মানের। নিজের বিশেষ অবস্থায় কাছের যোগ্য আলেমকে জিজ্ঞাসা করুন।',
          ar: 'هذا ملخّص وليس فتوى. قُدِّم قول الحنفية لأن أكثر قرّائنا عليه، وسائر المذاهب محلّ احترام. وفي حالتك الخاصة اسأل عالمًا مؤهلًا قريبًا منك.',
        }}
      />
    </View>
  )
}

/** Text button with a leading glyph, sized for a thumb. */
export function QuietButton({ label, glyph, onPress }: { label: string; glyph: Parameters<typeof Glyph>[0]['name']; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <PressableScale haptics="select" onPress={onPress} accessibilityLabel={label} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 34, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: c.accent }}>
      <Glyph name={glyph} size={13} color={c.accentForeground} weight="semibold" />
      <Txt variant="caption" weight="bold" color={c.accentForeground}>
        {label}
      </Txt>
    </PressableScale>
  )
}
