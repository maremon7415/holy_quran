/**
 * Downloads (`/downloads`): surahs saved for offline listening, grouped by reciter — storage used,
 * free space, "download all" for the current reciter, live progress with cancel, delete one / a
 * reciter / everything (with confirmation). Tapping a downloaded surah plays it (offline too).
 */
import { memo, useEffect, useMemo } from 'react'
import { Alert, Platform, View } from 'react-native'
import { router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReader } from '@shared/lib/stores/reader'
import { getReciter, reciterName, reciterStyle } from '@shared/lib/audio/reciters'
import { Button, Glyph, PressableScale, StateView, Txt } from '@/components/ui'
import { StarBadge } from '@/components/star-badge'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { calmIn, calmLayout } from '@/theme/motion'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { ensureAudioEngine } from '@/features/audio/engine'
import { usePlayer } from '@/features/audio/store'
import { ToastHost } from '@/features/audio/toast'
import { surahName } from '@/features/reader/format'
import { Avatar } from '@/screens/player/reciter-sheet'
import { useDownloads } from '@/features/downloads/store'
import { dlKey, formatBytes, fraction, totalBytes, totalsByReciter, type DownloadItem, type ReciterTotal } from '@/features/downloads/model'
import { canDownload, cancelAll, cancelDownload, downloadAll, downloadsSupported, freeSpace, onCellular, reconcile, removeAll, removeDownload, removeReciter } from '@/features/downloads/manager'
import { confirmRemove, useDownloadErrorToasts } from '@/features/downloads/ui'

type Item =
  | { t: 'head'; k: string }
  | { t: 'active'; k: string; key: string }
  | { t: 'group'; k: string; total: ReciterTotal; first: boolean }
  | { t: 'row'; k: string; it: DownloadItem; first: boolean; last: boolean }
  | { t: 'foot'; k: string }

function confirm(title: string, body: string, ok: string, cancel: string, run: () => void, destructive = true) {
  if (Platform.OS === 'web') return run()
  Alert.alert(title, body, [
    { text: cancel, style: 'cancel' },
    { text: ok, style: destructive ? 'destructive' : 'default', onPress: run },
  ])
}

export function DownloadsScreen() {
  const { c } = useTheme()
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const items = useDownloads((s) => s.items)
  const activeKeys = useDownloads((s) => Object.keys(s.active).join(','))
  useDownloadErrorToasts()
  useEffect(() => {
    reconcile()
    ensureAudioEngine()
  }, [])

  const data = useMemo<Item[]>(() => {
    const out: Item[] = [{ t: 'head', k: 'head' }]
    for (const key of activeKeys ? activeKeys.split(',') : []) out.push({ t: 'active', k: `a${key}`, key })
    totalsByReciter(items).forEach((total, gi) => {
      out.push({ t: 'group', k: `g${total.reciterId}`, total, first: gi === 0 })
      total.surahs.forEach((s, i) => out.push({ t: 'row', k: `r${total.reciterId}:${s}`, it: items[dlKey(total.reciterId, s)], first: i === 0, last: i === total.surahs.length - 1 }))
    })
    if (Object.keys(items).length) out.push({ t: 'foot', k: 'foot' })
    return out
  }, [items, activeKeys])

  if (!downloadsSupported) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.background }}>
        <StateView icon="listen" title={t({ en: 'Downloads live in the app', bn: 'ডাউনলোড অ্যাপে পাওয়া যায়', ar: 'التنزيلات متاحة في التطبيق' })} body={t({ en: 'Install Noor Quran on your phone to listen offline.', bn: 'অফলাইনে শুনতে ফোনে নূর কুরআন ইনস্টল করুন।', ar: 'ثبّت نور القرآن على هاتفك للاستماع دون اتصال.' })} />
      </View>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FlashList
        data={data}
        keyExtractor={(it) => it.k}
        getItemType={(it) => it.t}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: insets.bottom + space.huge }}
        renderItem={({ item, index }) => {
          switch (item.t) {
            case 'head':
              return <Header empty={!Object.keys(items).length} />
            case 'active':
              return <ActiveRow k={item.key} i={index} />
            case 'group':
              return <GroupHeader total={item.total} first={item.first} />
            case 'row':
              return <Row it={item.it} first={item.first} last={item.last} />
            case 'foot':
              return <Footer />
          }
        }}
      />
      <ToastHost />
    </View>
  )
}

/* ------------------------------------------------------------ header: storage + current reciter */

function Header({ empty }: { empty: boolean }) {
  const { c, shadow } = useTheme()
  const { t, n, lang } = useI18n()
  const items = useDownloads((s) => s.items)
  const rid = useReader((s) => s.reciterId)
  const r = getReciter(rid)
  const used = totalBytes(items)
  const count = Object.keys(items).length
  const reciters = totalsByReciter(items).length
  const mine = Object.values(items).filter((it) => it.reciterId === rid).length
  const busyMine = useDownloads((s) => Object.values(s.active).some((a) => a.reciterId === rid))
  // free space is cheap to read (a stat call); refresh it whenever the set of downloads changes
  const free = useMemo(() => (count >= 0 ? freeSpace() : 0), [count])
  const fmt = (b: number) => formatBytes(b, n)

  const getAll = async () => {
    const left = 114 - mine
    const cell = await onCellular()
    const body = cell
      ? t({ en: `${left} surahs, roughly 0.5–2 GB. You’re on mobile data — Wi-Fi is recommended.`, bn: `${n(left)}টি সূরা, প্রায় ০.৫–২ জিবি। আপনি মোবাইল ডেটায় আছেন — ওয়াই-ফাই ভালো।`, ar: `${left} سورة، نحو ٠٫٥–٢ غيغابايت. أنت على بيانات الجوال — يُنصح بشبكة Wi-Fi.` })
      : t({ en: `${left} surahs, roughly 0.5–2 GB. Keep the app open while it downloads.`, bn: `${n(left)}টি সূরা, প্রায় ০.৫–২ জিবি। ডাউনলোডের সময় অ্যাপ খোলা রাখুন।`, ar: `${left} سورة، نحو ٠٫٥–٢ غيغابايت. أبقِ التطبيق مفتوحًا أثناء التنزيل.` })
    confirm(
      t({ en: `Download all of ${reciterName('en', r)}?`, bn: `${reciterName('bn', r)}-এর সব সূরা ডাউনলোড করবেন?`, ar: `تنزيل كل تلاوات ${reciterName('ar', r)}؟` }),
      body,
      t({ en: 'Download', bn: 'ডাউনলোড', ar: 'تنزيل' }),
      t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }),
      () => {
        haptic.firm()
        downloadAll(rid)
      },
      false,
    )
  }

  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.md, gap: space.lg }}>
      <Animated.View entering={calmIn(0)} style={[{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, padding: space.lg, gap: space.xs }, shadow(1)]}>
        <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
          {t({ en: 'Storage used', bn: 'ব্যবহৃত জায়গা', ar: 'المساحة المستخدمة' })}
        </Txt>
        <Txt variant="title" weight="bold" style={{ fontVariant: ['tabular-nums'] }} accessibilityRole="header">
          {count ? fmt(used) : n(0)}
        </Txt>
        <Txt variant="caption" tone="muted">
          {t({ en: `${count} surahs · ${reciters} reciters`, bn: `${n(count)}টি সূরা · ${n(reciters)} জন ক্বারী`, ar: `${n(count)} سورة · ${n(reciters)} قرّاء` })}
          {free > 0 ? ` · ${t({ en: `${fmt(free)} free`, bn: `${fmt(free)} খালি`, ar: `${fmt(free)} متاحة` })}` : ''}
        </Txt>
      </Animated.View>

      <Animated.View entering={calmIn(1)} style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.accent, padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Avatar r={r} size={44} selected />
          <View style={{ flex: 1 }}>
            <Txt variant="callout" weight="bold" numberOfLines={1} color={c.accentForeground}>
              {reciterName(lang, r)}
            </Txt>
            <Txt variant="caption" tone="muted" numberOfLines={1}>
              {canDownload(rid) ? t({ en: `${mine} of 114 surahs on this device`, bn: `এই ডিভাইসে ১১৪টির মধ্যে ${n(mine)}টি সূরা`, ar: `${n(mine)} من ١١٤ سورة على هذا الجهاز` }) : reciterStyle(lang, r.style)}
            </Txt>
          </View>
        </View>
        {canDownload(rid) ? (
          <>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: c.border, overflow: 'hidden' }} accessible={false}>
              <View style={{ width: `${(mine / 114) * 100}%`, height: 4, borderRadius: 2, backgroundColor: c.primary }} />
            </View>
            {mine < 114 ? (
              busyMine ? (
                <Button kind="secondary" size="sm" icon="close" label={t({ en: 'Stop downloads', bn: 'ডাউনলোড থামান', ar: 'إيقاف التنزيلات' })} onPress={() => cancelAll(rid)} style={{ alignSelf: 'flex-start' }} />
              ) : (
                <Button size="sm" icon="download" label={t({ en: 'Download all surahs', bn: 'সব সূরা ডাউনলোড', ar: 'تنزيل كل السور' })} onPress={() => void getAll()} style={{ alignSelf: 'flex-start' }} />
              )
            ) : null}
          </>
        ) : (
          <View style={{ gap: space.sm }}>
            <Txt variant="caption" tone="muted">
              {t({ en: 'This reciter streams ayah by ayah, so it can’t be saved offline. Word-sync reciters can.', bn: 'এই ক্বারীর তিলাওয়াত আয়াত অনুযায়ী স্ট্রিম হয়, তাই অফলাইনে রাখা যায় না। শব্দ-সিঙ্ক ক্বারীদের রাখা যায়।', ar: 'هذا القارئ يُبث آية بآية فلا يمكن حفظه دون اتصال. قرّاء تزامن الكلمات يمكن حفظهم.' })}
            </Txt>
            <Button kind="secondary" size="sm" icon="waveform" label={t({ en: 'Choose a reciter', bn: 'ক্বারী বেছে নিন', ar: 'اختر قارئًا' })} onPress={() => router.push('/listen')} style={{ alignSelf: 'flex-start' }} />
          </View>
        )}
      </Animated.View>

      {empty ? (
        <Animated.View entering={calmIn(2)} style={{ paddingTop: space.lg }}>
          <StateView icon="listen" title={t({ en: 'No downloads yet', bn: 'এখনো কোনো ডাউনলোড নেই', ar: 'لا توجد تنزيلات بعد' })} body={t({ en: 'Tap the arrow next to any surah in Listen to keep it for offline listening.', bn: 'শুনুন পাতায় যেকোনো সূরার পাশের তীরে ট্যাপ করে অফলাইনে শোনার জন্য রেখে দিন।', ar: 'اضغط السهم بجانب أي سورة في صفحة الاستماع لحفظها للاستماع دون اتصال.' })} action={t({ en: 'Browse surahs', bn: 'সূরা দেখুন', ar: 'تصفّح السور' })} onAction={() => router.push('/listen')} />
        </Animated.View>
      ) : null}
    </View>
  )
}

/* ------------------------------------------------------------ in-flight */

const ActiveRow = memo(function ActiveRow({ k, i }: { k: string; i: number }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const a = useDownloads((s) => s.active[k])
  if (!a) return null
  const f = fraction(a.written, a.total)
  const r = getReciter(a.reciterId)
  const status = a.state === 'queued' ? t({ en: 'Waiting…', bn: 'অপেক্ষায়…', ar: 'في الانتظار…' }) : f != null ? `${n(Math.round(f * 100))}% · ${formatBytes(a.written, n)} / ${formatBytes(a.total, n)}` : t({ en: 'Starting…', bn: 'শুরু হচ্ছে…', ar: 'جارٍ البدء…' })
  return (
    <Animated.View entering={calmIn(i, { max: 4 })} layout={calmLayout} style={{ marginHorizontal: gutter, marginTop: i === 1 ? space.xl : space.sm, padding: space.md, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Glyph name="download" size={18} color={c.primary} />
        <View style={{ flex: 1 }}>
          <Txt variant="callout" weight="bold" numberOfLines={1}>
            {surahName(a.surah, lang)} · <Txt variant="caption" tone="muted">{reciterName(lang, r)}</Txt>
          </Txt>
          <Txt variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
            {status}
          </Txt>
        </View>
        <PressableScale haptics="select" scaleTo={0.9} hitSlop={8} onPress={() => cancelDownload(a.reciterId, a.surah)} accessibilityLabel={t({ en: `Cancel ${surahName(a.surah, lang)}`, bn: `${surahName(a.surah, lang)} বাতিল`, ar: `إلغاء ${surahName(a.surah, lang)}` })} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.secondary }}>
          <Glyph name="close" size={14} color={c.foreground} weight="semibold" />
        </PressableScale>
      </View>
      <View style={{ height: 3, borderRadius: 2, backgroundColor: c.border, overflow: 'hidden' }} accessible={false}>
        <View style={{ width: `${Math.max(3, (f ?? 0) * 100)}%`, height: 3, borderRadius: 2, backgroundColor: c.primary, opacity: f == null ? 0.4 : 1 }} />
      </View>
    </Animated.View>
  )
})

/* ------------------------------------------------------------ groups */

function GroupHeader({ total, first }: { total: ReciterTotal; first: boolean }) {
  const { t, n, lang } = useI18n()
  const r = getReciter(total.reciterId)
  const name = reciterName(lang, r)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, paddingHorizontal: gutter + 4, marginTop: first ? space.xxl : space.xl, marginBottom: space.sm }}>
      <View style={{ flex: 1 }}>
        <Txt variant="caption" weight="bold" tone="muted" accessibilityRole="header" numberOfLines={1} style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
          {name}
        </Txt>
        <Txt variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {t({ en: `${total.count} surahs · ${formatBytes(total.bytes)}`, bn: `${n(total.count)}টি সূরা · ${formatBytes(total.bytes, n)}`, ar: `${n(total.count)} سورة · ${formatBytes(total.bytes, n)}` })}
        </Txt>
      </View>
      <PressableScale
        haptics="select"
        scaleTo={0.94}
        hitSlop={8}
        onPress={() =>
          confirm(
            t({ en: `Remove all of ${reciterName('en', r)}?`, bn: `${reciterName('bn', r)}-এর সব ডাউনলোড মুছবেন?`, ar: `حذف كل تنزيلات ${reciterName('ar', r)}؟` }),
            t({ en: `Frees ${formatBytes(total.bytes)}.`, bn: `${formatBytes(total.bytes, n)} খালি হবে।`, ar: `سيُحرّر ${formatBytes(total.bytes, n)}.` }),
            t({ en: 'Remove', bn: 'মুছুন', ar: 'حذف' }),
            t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }),
            () => {
              haptic.warn()
              removeReciter(total.reciterId)
            },
          )
        }
        accessibilityLabel={t({ en: `Remove all downloads of ${name}`, bn: `${name}-এর সব ডাউনলোড মুছুন`, ar: `حذف كل تنزيلات ${name}` })}
        style={{ minHeight: 32, justifyContent: 'center' }}>
        <Txt variant="caption" weight="bold" tone="danger">
          {t({ en: 'Remove all', bn: 'সব মুছুন', ar: 'حذف الكل' })}
        </Txt>
      </PressableScale>
    </View>
  )
}

const Row = memo(function Row({ it, first, last }: { it: DownloadItem; first: boolean; last: boolean }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const name = surahName(it.surah, lang)
  const rid = useReader((s) => s.reciterId)
  const mine = usePlayer((s) => s.queue?.surah === it.surah && s.status !== 'idle') && rid === it.reciterId
  const play = () => {
    if (useReader.getState().reciterId !== it.reciterId) useReader.getState().set({ reciterId: it.reciterId })
    const p = usePlayer.getState()
    if (mine) p.toggle()
    else p.playSurah(it.surah, 1)
  }
  return (
    <View style={{ marginHorizontal: gutter, backgroundColor: c.card, borderLeftWidth: 1, borderRightWidth: 1, borderColor: c.border, borderTopWidth: first ? 1 : 0, borderTopLeftRadius: first ? radius.lg : 0, borderTopRightRadius: first ? radius.lg : 0, borderBottomWidth: last ? 1 : 0, borderBottomLeftRadius: last ? radius.lg : 0, borderBottomRightRadius: last ? radius.lg : 0, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <PressableScale haptics="tap" scaleTo={0.985} onPress={play} accessibilityLabel={`${t({ en: 'Play', bn: 'শুনুন', ar: 'تشغيل' })} ${name}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingStart: space.md, paddingVertical: space.sm + 2 }}>
          <StarBadge label={n(it.surah)} size={34} active={mine} />
          <View style={{ flex: 1 }}>
            <Txt variant="callout" weight="bold" numberOfLines={1} color={mine ? c.primary : c.foreground}>
              {name}
            </Txt>
            <Txt variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
              {formatBytes(it.bytes, n)}
            </Txt>
          </View>
        </PressableScale>
        <PressableScale haptics={false} scaleTo={0.9} hitSlop={6} onPress={() => confirmRemove(t, name, () => removeDownload(it.reciterId, it.surah))} accessibilityLabel={t({ en: `Remove ${name}`, bn: `${name} মুছুন`, ar: `حذف ${name}` })} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Glyph name="trash" size={17} color={c.mutedForeground} />
        </PressableScale>
      </View>
      {last ? null : <View style={{ height: 1, backgroundColor: c.border, marginStart: space.md + 34 + space.md }} />}
    </View>
  )
})

/* ------------------------------------------------------------ footer */

function Footer() {
  const { t, n } = useI18n()
  const used = useDownloads((s) => totalBytes(s.items))
  return (
    <View style={{ alignItems: 'center', marginTop: space.xxl, paddingHorizontal: gutter, gap: space.sm }}>
      <Button
        kind="ghost"
        icon="trash"
        label={t({ en: 'Remove all downloads', bn: 'সব ডাউনলোড মুছুন', ar: 'حذف كل التنزيلات' })}
        onPress={() =>
          confirm(
            t({ en: 'Remove all downloads?', bn: 'সব ডাউনলোড মুছবেন?', ar: 'حذف كل التنزيلات؟' }),
            t({ en: `Frees ${formatBytes(used)}. Recitations will stream again.`, bn: `${formatBytes(used, n)} খালি হবে। তিলাওয়াত আবার স্ট্রিম হবে।`, ar: `سيُحرّر ${formatBytes(used, n)}. ستُبث التلاوات عبر الإنترنت مجددًا.` }),
            t({ en: 'Remove all', bn: 'সব মুছুন', ar: 'حذف الكل' }),
            t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }),
            () => {
              haptic.warn()
              removeAll()
            },
          )
        }
      />
      <Txt variant="caption" tone="muted" center>
        {t({ en: 'Downloads stay on this device and play without internet. Keep the app open while a download runs.', bn: 'ডাউনলোড এই ডিভাইসেই থাকে এবং ইন্টারনেট ছাড়াই চলে। ডাউনলোড চলার সময় অ্যাপ খোলা রাখুন।', ar: 'تبقى التنزيلات على هذا الجهاز وتعمل دون إنترنت. أبقِ التطبيق مفتوحًا أثناء التنزيل.' })}
      </Txt>
    </View>
  )
}
