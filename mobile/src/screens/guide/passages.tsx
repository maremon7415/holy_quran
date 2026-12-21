/** Arabic in the guide: words to say (duas) and Quran passages, straight from the bundled corpus. */
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { router } from 'expo-router'
import { refLabelFor } from '@shared/lib/i18n/quran'
import { resolveDua } from '@shared/lib/guide/duas'
import { usePlayer } from '@shared/lib/stores/player'
import { Glyph, IconButton, PressableScale, Skeleton, StateView, Txt } from '@/components/ui'
import { ensureAudioEngine } from '@/features/audio/engine'
import { ayahMarker } from '@/features/reader/format'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { ArabicText, useCopy } from '../more/kit'
import { useRefVerses } from '../more/refs'
import { Copy, Say, Sources, useGuideType, type L } from './copy'

const parse = (ref: string) => {
  const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(ref)
  return m ? { s: +m[1], from: +m[2], to: +(m[3] ?? m[2]) } : null
}

/** Recitation of a passage, from the same player as the reader. */
export function PlayRef({ quranRef, size = 36 }: { quranRef: string; size?: number }) {
  const { t, n, lang } = useI18n()
  const p = parse(quranRef)
  const mine = usePlayer((s) => !!p && s.queue?.surah === p.s && s.queue.from === p.from && s.queue.to === p.to)
  const status = usePlayer((s) => (mine ? s.status : 'idle'))
  if (!p) return null
  const on = status === 'playing' || status === 'loading'
  const name = n(refLabelFor(lang, quranRef))
  return (
    <IconButton
      icon={on ? 'pause' : 'play'}
      size={size}
      label={on ? t({ en: `Pause ${name}`, bn: `${name} থামান`, ar: `إيقاف ${name}` }) : t({ en: `Listen to ${name}`, bn: `${name} শুনুন`, ar: `استمع إلى ${name}` })}
      accessibilityState={{ busy: status === 'loading' }}
      onPress={() => {
        ensureAudioEngine()
        const player = usePlayer.getState()
        if (mine && status !== 'idle') player.toggle()
        else player.playRange(p.s, p.from, p.to)
      }}
    />
  )
}

function Lines() {
  return (
    <View style={{ gap: space.sm }}>
      <Skeleton h={30} />
      <Skeleton h={14} w="80%" />
    </View>
  )
}

function Passage({ quranRef }: { quranRef: string }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const { arabic } = useGuideType()
  const { data, isError, refetch } = useRefVerses([quranRef])
  const p = parse(quranRef)
  if (!p) return null
  const label = n(refLabelFor(lang, quranRef))
  return (
    <View style={{ borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous', padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <PressableScale onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(p.s), ayah: String(p.from) } })} accessibilityRole="link" accessibilityLabel={`${label}. ${t({ en: 'Read in context', bn: 'প্রসঙ্গসহ পড়ুন', ar: 'اقرأ في سياقها' })}`} hitSlop={8} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt variant="caption" weight="bold" tone="gold" style={{ flexShrink: 1 }}>
            {label}
          </Txt>
          <Glyph name="chevron.right" size={10} color={c.gold} weight="bold" />
        </PressableScale>
        <PlayRef quranRef={quranRef} />
      </View>
      {isError ? (
        <StateView title={t({ en: 'Could not read the ayahs', bn: 'আয়াত পড়া যায়নি', ar: 'تعذّرت القراءة' })} action={t({ en: 'Try again', bn: 'আবার চেষ্টা', ar: 'أعد' })} onAction={() => refetch()} />
      ) : !data ? (
        <Lines />
      ) : (
        data.map((v, i) => (
          <View key={v.id} style={{ gap: space.xs, borderTopWidth: i ? 1 : 0, borderTopColor: c.border, paddingTop: i ? space.md : 0 }}>
            <ArabicText size={arabic}>
              {v.ar.trim()}
              <Text style={{ color: c.gold }}>{ayahMarker(v.a)}</Text>
            </ArabicText>
            {lang === 'bn' && v.bt ? <Copy v={{ en: v.bt, bn: v.bt }} d={-2} tone="primary" /> : null}
            <Copy v={{ en: v.en, bn: v.bn ?? v.en }} d={-1} tone="muted" />
          </View>
        ))
      )}
    </View>
  )
}

export function QuranPassages({ refs }: { refs: string[] }) {
  return (
    <View style={{ gap: space.md }}>
      {refs.map((r) => (
        <Passage key={r} quranRef={r} />
      ))}
    </View>
  )
}

/** Words to say: title, Arabic, pronunciation, meaning. */
export function Words({ title, ar, say, sayBn, meaning, note, big, play, loading, children }: { title: L; ar?: string; say?: string; sayBn?: string; meaning?: L; note?: L; big?: boolean; /** Quran ref with a recitation */ play?: string; loading?: boolean; children?: ReactNode }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const { arabic } = useGuideType()
  const { copied, copy } = useCopy()
  // Bangla readers get the Bangla pronunciation, others the Latin one; the Arabic UI needs neither
  const spoken = lang === 'bn' ? (sayBn ?? say) : lang === 'en' ? say : undefined
  const latin = lang !== 'bn' || !sayBn
  const text = [t(title), ar, spoken, meaning ? t(meaning) : ''].filter(Boolean).join('\n\n')
  return (
    <View style={{ borderStartWidth: 2, borderStartColor: c.gold, paddingStart: space.lg, gap: space.xs + 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Say v={title} variant="caption" weight="bold" tone="gold" style={{ flex: 1 }} />
        {play ? <PlayRef quranRef={play} size={34} /> : null}
        {ar ? <IconButton icon={copied ? 'check' : 'copy'} size={34} tone="clear" iconSize={15} haptics={false} label={copied ? t({ en: 'Copied', bn: 'কপি হয়েছে', ar: 'تم النسخ' }) : t({ en: 'Copy', bn: 'কপি', ar: 'نسخ' })} onPress={() => copy(text)} /> : null}
      </View>
      {ar ? <ArabicText size={big ? Math.min(52, Math.round(arabic * 1.12)) : arabic}>{ar}</ArabicText> : loading ? <Lines /> : null}
      {spoken ? <Copy v={{ en: spoken, bn: latin ? undefined : spoken }} d={big ? 0 : -1} tone="primary" style={latin ? { fontStyle: 'italic' } : undefined} /> : null}
      {meaning ? <Copy v={meaning} d={big ? 0 : -1} tone="muted" /> : null}
      {note ? <Copy v={note} d={-3} tone="muted" /> : null}
      {children}
    </View>
  )
}

export function DuaBlock({ id, big }: { id: string; big?: boolean }) {
  const d = resolveDua(id)
  const { t } = useI18n()
  const { data } = useRefVerses(d?.quran ? [d.quran] : undefined)
  if (!d) return null
  const join = (f: (v: NonNullable<typeof data>[number]) => string | null, sep = ' ') => data?.map(f).filter(Boolean).join(sep) || undefined
  const ar = d.ar ?? join((v) => v.ar.trim(), ' ۝ ')
  const en = join((v) => v.en)
  const meaning = d.meaning ?? (en ? { en, bn: join((v) => v.bn) ?? en } : undefined)
  const slug = d.slug
  return (
    <Words title={d.title} ar={ar} say={d.tl ?? join((v) => v.tl)} sayBn={d.tlBn ?? join((v) => v.bt)} meaning={meaning} note={d.note} big={big} play={d.quran} loading={!!d.quran && !data}>
      {d.refs.length ? (
        <Sources refs={d.refs} />
      ) : slug ? (
        <PressableScale scaleTo={0.98} hitSlop={8} accessibilityRole="link" onPress={() => router.push({ pathname: '/duas/[id]', params: { id: slug } })} style={{ alignSelf: 'flex-start', paddingVertical: 5 }}>
          <Txt variant="caption" weight="semi" tone="primary" script={d.source ? 'en' : 'ui'} style={{ textDecorationLine: 'underline' }}>
            {d.source ?? t({ en: 'Dua page', bn: 'দোয়ার পাতা', ar: 'صفحة الدعاء' })}
          </Txt>
        </PressableScale>
      ) : null}
    </Words>
  )
}
