/** "Share as image" panel inside the ayah sheet: theme choice, a live preview of the card, and the share button. */
import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { Image } from 'expo-image'
import Animated from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import type { Lang } from '@shared/lib/i18n/t'
import { Button, Glyph, NoorLoader, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { calmIn } from '@/theme/motion'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { toast } from '@/features/audio/toast'
import { CARD_ASPECT, CARD_THEMES, CARD_THEME_IDS, ayahCardUrl, lastCardTheme, rememberCardTheme, shareAyahCard, type CardTheme } from '@/features/reader/share-card'
import type { VerseRow } from '@/data/quran-db'

const PREVIEW_W = 208

export function ShareImageView({ v, onBack, onDone }: { v: VerseRow; onBack: () => void; onDone: () => void }) {
  const { c, shadow } = useTheme()
  const { t, lang } = useI18n()
  const cardLang = (useAppStore((s) => s.language) as Lang) || 'en'
  const [theme, setTheme] = useState<CardTheme>(lastCardTheme())
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const ctl = useRef<AbortController | null>(null)
  useEffect(() => () => ctl.current?.abort(), [])

  const pick = (id: CardTheme) => {
    if (id === theme || busy) return
    rememberCardTheme(id)
    setTheme(id)
    setState('loading')
  }
  const share = async () => {
    if (busy) return
    setBusy(true)
    ctl.current = new AbortController()
    try {
      const how = await shareAyahCard(v, cardLang, theme, ctl.current.signal)
      if (how === 'text') toast(t({ en: 'Couldn’t make the image — shared as text', bn: 'ছবি তৈরি হয়নি — লেখা হিসেবে শেয়ার হয়েছে', ar: 'تعذّر إنشاء الصورة — تمت المشاركة كنص' }), { kind: 'error' })
      else haptic.success()
      onDone()
    } catch {
      /* aborted (sheet closed) */
    } finally {
      setBusy(false)
    }
  }

  return (
    <Animated.View entering={calmIn(0)} style={{ paddingHorizontal: space.lg, paddingBottom: space.sm, gap: space.lg, alignItems: 'center' }}>
      <View style={[{ width: PREVIEW_W, aspectRatio: CARD_ASPECT, borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: CARD_THEMES[theme].swatch, borderWidth: 1, borderColor: c.border }, shadow(2)]} accessibilityLabel={t({ en: 'Card preview', bn: 'কার্ডের প্রিভিউ', ar: 'معاينة البطاقة' })} accessibilityRole="image">
        <Image
          key={`${theme}-${attempt}`}
          source={{ uri: ayahCardUrl(v.s, v.a, cardLang, theme) }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={220}
          onLoad={() => setState('ready')}
          onError={() => setState('error')}
        />
        {state === 'loading' ? (
          <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <NoorLoader size={40} delay={80} />
          </View>
        ) : null}
        {state === 'error' ? (
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: space.md, gap: space.sm, backgroundColor: c.card }}>
            <Txt variant="caption" tone="muted" center>
              {t({ en: 'Preview needs an internet connection. You can still share the ayah as text.', bn: 'প্রিভিউর জন্য ইন্টারনেট দরকার। চাইলে আয়াতটি লেখা হিসেবে শেয়ার করতে পারেন।', ar: 'تحتاج المعاينة إلى الإنترنت. يمكنك مشاركة الآية كنص.' })}
            </Txt>
            <Button size="sm" kind="secondary" label={t({ en: 'Retry', bn: 'আবার চেষ্টা', ar: 'أعد المحاولة' })} onPress={() => (setState('loading'), setAttempt((n) => n + 1))} />
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'center' }} accessibilityRole="radiogroup">
        {CARD_THEME_IDS.map((id) => {
          const on = id === theme
          const name = lang === 'bn' ? CARD_THEMES[id].name.bn : lang === 'ar' ? CARD_THEMES[id].name.ar ?? CARD_THEMES[id].name.en : CARD_THEMES[id].name.en
          return (
            <PressableScale key={id} haptics="select" scaleTo={0.92} onPress={() => pick(id)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={name} style={{ alignItems: 'center', gap: space.xs + 2 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, padding: 3, borderWidth: 2, borderColor: on ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: '100%', height: '100%', borderRadius: 20, backgroundColor: CARD_THEMES[id].swatch, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Glyph name="check" size={14} color={CARD_THEMES[id].accent} weight="bold" /> : null}
                </View>
              </View>
              <Txt variant="micro" weight={on ? 'bold' : 'medium'} tone={on ? 'fg' : 'muted'} style={{ letterSpacing: 0 }}>
                {name}
              </Txt>
            </PressableScale>
          )
        })}
      </View>

      <View style={{ width: '100%', gap: space.xs }}>
        <Button size="lg" icon="share" loading={busy} label={busy ? t({ en: 'Preparing…', bn: 'তৈরি হচ্ছে…', ar: 'جارٍ التجهيز…' }) : t({ en: 'Share image', bn: 'ছবি শেয়ার করুন', ar: 'مشاركة الصورة' })} onPress={share} />
        <Button size="md" kind="ghost" disabled={busy} label={t({ en: 'Back', bn: 'ফিরে যান', ar: 'رجوع' })} onPress={onBack} />
      </View>
    </Animated.View>
  )
}
