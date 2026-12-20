import { useEffect, useState } from 'react'
import { Alert, Platform, View } from 'react-native'
import { Image } from 'expo-image'
import Animated, { FadeIn, FadeInDown, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, useReducedMotion } from 'react-native-reanimated'
import { Button, Glyph, InlineLoader, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'
import { haptic } from '@/lib/haptics'
import { toast } from '@/features/audio/toast'
import { deleteAccount, deleteCloudData, resumeSync, signIn, signOut, syncNow, useSyncState } from '@/features/sync'
import { Divider, Pad, Row, pill } from './parts'

type T = ReturnType<typeof useI18n>['t']
type N = ReturnType<typeof useI18n>['n']

function ago(iso: string | null, now: number, t: T, n: N) {
  if (!iso) return t({ en: 'Not yet', bn: 'এখনো হয়নি', ar: 'ليس بعد' })
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000))
  if (s < 45) return t({ en: 'Just now', bn: 'এইমাত্র', ar: 'الآن' })
  const m = Math.round(s / 60)
  if (m < 60) return t({ en: `${m} min ago`, bn: `${n(m)} মিনিট আগে`, ar: `قبل ${n(m)} د` })
  const h = Math.round(m / 60)
  if (h < 24) return t({ en: `${h} h ago`, bn: `${n(h)} ঘণ্টা আগে`, ar: `قبل ${n(h)} س` })
  const d = Math.round(h / 24)
  return t({ en: `${d} d ago`, bn: `${n(d)} দিন আগে`, ar: `قبل ${n(d)} يوم` })
}

/** confirm with a native alert (window.confirm in the web preview) */
function confirm(title: string, body: string, ok: string, cancel: string, destructive = false): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`))
  return new Promise((res) =>
    Alert.alert(title, body, [
      { text: cancel, style: 'cancel', onPress: () => res(false) },
      { text: ok, style: destructive ? 'destructive' : 'default', onPress: () => res(true) },
    ], { cancelable: true, onDismiss: () => res(false) }),
  )
}

/** status dot: breathes while syncing, steady otherwise */
function Dot({ color, live }: { color: string; live: boolean }) {
  const reduced = useReducedMotion()
  const v = useSharedValue(1)
  useEffect(() => {
    v.value = live && !reduced ? withRepeat(withSequence(withTiming(0.35, { duration: 650 }), withTiming(1, { duration: 650 })), -1, false) : withTiming(1)
  }, [live, reduced, v])
  const st = useAnimatedStyle(() => ({ opacity: v.value }))
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }, st]} />
}

function Avatar({ name, image }: { name?: string | null; image?: string | null }) {
  const { c } = useTheme()
  const initial = (name ?? '?').trim().charAt(0).toUpperCase() || '?'
  return (
    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: c.goldSoft }}>
      {image ? <Image source={image} style={{ width: 48, height: 48 }} contentFit="cover" transition={200} accessibilityIgnoresInvertColors /> : <Txt variant="title" weight="bold" tone="primary">{initial}</Txt>}
    </View>
  )
}

export function AccountSection() {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const s = useSyncState()
  const now = useNow(30_000)
  const [busy, setBusy] = useState<null | 'in' | 'sync' | 'delete' | 'account'>(null)
  const [err, setErr] = useState<string | null>(null)

  const doSignIn = async () => {
    setErr(null)
    setBusy('in')
    const r = await signIn().catch(() => 'error' as const)
    setBusy(null)
    if (r === 'ok') haptic.success()
    else if (r === 'error') {
      haptic.warn()
      setErr(t({ en: 'Sign-in didn’t finish. Check your connection and try again.', bn: 'সাইন ইন সম্পন্ন হয়নি। সংযোগ দেখে আবার চেষ্টা করুন।', ar: 'لم يكتمل تسجيل الدخول. تحقق من الاتصال وحاول مجددًا.' }))
    }
  }

  const doSync = async () => {
    setBusy('sync')
    await syncNow().catch(() => {})
    setBusy(null)
    if (useSyncState.getState().status === 'synced') haptic.success()
  }

  const doSignOut = async () => {
    const ok = await confirm(
      t({ en: 'Sign out?', bn: 'সাইন আউট করবেন?', ar: 'تسجيل الخروج؟' }),
      t({ en: 'Your data stays on this phone. Sync stops until you sign in again.', bn: 'আপনার ডেটা এই ফোনেই থাকবে। আবার সাইন ইন না করা পর্যন্ত সিঙ্ক বন্ধ থাকবে।', ar: 'تبقى بياناتك على هذا الهاتف. تتوقف المزامنة حتى تسجّل الدخول مجددًا.' }),
      t({ en: 'Sign out', bn: 'সাইন আউট', ar: 'خروج' }),
      t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }),
    )
    if (!ok) return
    haptic.firm()
    await signOut()
  }

  const doDelete = async () => {
    const ok = await confirm(
      t({ en: 'Delete cloud copy?', bn: 'ক্লাউড কপি মুছবেন?', ar: 'حذف النسخة السحابية؟' }),
      t({ en: 'Removes your synced data from noorquran.io and pauses sync on your other devices. Data on this phone is kept.', bn: 'noorquran.io থেকে সিঙ্ক করা ডেটা মুছে যাবে এবং অন্য ডিভাইসে সিঙ্ক থেমে যাবে। এই ফোনের ডেটা থাকবে।', ar: 'يحذف بياناتك المتزامنة من noorquran.io ويوقف المزامنة على أجهزتك الأخرى. تبقى البيانات على هذا الهاتف.' }),
      t({ en: 'Delete', bn: 'মুছুন', ar: 'حذف' }),
      t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }),
      true,
    )
    if (!ok) return
    setBusy('delete')
    await deleteCloudData().catch(() => {})
    setBusy(null)
    haptic.warn()
  }

  const doDeleteAccount = async () => {
    const cancel = t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' })
    const first = await confirm(
      t({ en: 'Delete your account?', bn: 'অ্যাকাউন্ট মুছবেন?', ar: 'حذف حسابك؟' }),
      t({ en: 'This permanently deletes your noorquran.io account and everything synced to it. Data on this phone is kept.', bn: 'এটি আপনার noorquran.io অ্যাকাউন্ট ও সিঙ্ক করা সব ডেটা স্থায়ীভাবে মুছে দেবে। এই ফোনের ডেটা থাকবে।', ar: 'يحذف هذا حسابك في noorquran.io وكل ما تمت مزامنته نهائيًا. تبقى البيانات على هذا الهاتف.' }),
      t({ en: 'Continue', bn: 'চালিয়ে যান', ar: 'متابعة' }),
      cancel,
      true,
    )
    if (!first) return
    haptic.warn()
    const second = await confirm(
      t({ en: 'This can’t be undone', bn: 'এটি আর ফেরানো যাবে না', ar: 'لا يمكن التراجع' }),
      t({ en: 'Your account will be gone for good. Are you sure?', bn: 'আপনার অ্যাকাউন্ট চিরতরে মুছে যাবে। আপনি কি নিশ্চিত?', ar: 'سيُحذف حسابك نهائيًا. هل أنت متأكد؟' }),
      t({ en: 'Delete account', bn: 'অ্যাকাউন্ট মুছুন', ar: 'حذف الحساب' }),
      cancel,
      true,
    )
    if (!second) return
    setErr(null)
    setBusy('account')
    const r = await deleteAccount().catch(() => 'error' as const)
    setBusy(null)
    if (r === 'ok') {
      haptic.success()
      toast(t({ en: 'Account deleted', bn: 'অ্যাকাউন্ট মুছে ফেলা হয়েছে', ar: 'تم حذف الحساب' }), { kind: 'success' })
    } else {
      haptic.warn()
      const msg = t({ en: 'Couldn’t delete your account. Check your connection and try again.', bn: 'অ্যাকাউন্ট মোছা যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।', ar: 'تعذّر حذف الحساب. تحقق من الاتصال وحاول مجددًا.' })
      setErr(msg)
      toast(msg, { kind: 'error' })
    }
  }

  if (s.status === 'checking' || s.enabled === null) {
    return (
      <Pad>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 40 }}>
          <InlineLoader />
          <Txt variant="callout" tone="muted">{t({ en: 'Checking your account…', bn: 'অ্যাকাউন্ট দেখা হচ্ছে…', ar: 'جارٍ التحقق من الحساب…' })}</Txt>
        </View>
      </Pad>
    )
  }

  if (!s.user || s.status === 'signed-out') {
    return (
      <Animated.View entering={FadeIn.duration(220)} layout={LinearTransition.springify().damping(18)}>
        <Pad gap={space.md}>
          <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Glyph name="sync" size={20} color={c.primary} weight="semibold" />
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="body" weight="bold">{t({ en: 'Sync with noorquran.io', bn: 'noorquran.io এর সাথে সিঙ্ক', ar: 'المزامنة مع noorquran.io' })}</Txt>
              <Txt variant="caption" tone="muted">{t({ en: 'Bookmarks, reading progress, hifz and settings — the same on your phone and the web.', bn: 'বুকমার্ক, পড়ার অগ্রগতি, হিফজ ও সেটিংস — ফোন ও ওয়েবে একই।', ar: 'العلامات وتقدّم القراءة والحفظ والإعدادات — نفسها على الهاتف والويب.' })}</Txt>
            </View>
          </View>
          <Button label={t({ en: 'Sign in', bn: 'সাইন ইন', ar: 'تسجيل الدخول' })} icon="person" loading={busy === 'in'} onPress={doSignIn} />
          {err ? (
            <Animated.View entering={FadeInDown.duration(200)} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
              <Glyph name="info" size={14} color={c.destructive} />
              <Txt variant="caption" style={{ color: c.destructive, flex: 1 }}>{err}</Txt>
            </Animated.View>
          ) : null}
          <Txt variant="micro" tone="muted" center>{t({ en: 'Optional. Everything works offline without an account.', bn: 'ঐচ্ছিক। অ্যাকাউন্ট ছাড়াও সবকিছু অফলাইনে চলে।', ar: 'اختياري. كل شيء يعمل دون اتصال وبلا حساب.' })}</Txt>
        </Pad>
      </Animated.View>
    )
  }

  const st = s.status
  const statusInfo = {
    syncing: { color: c.gold, label: t({ en: 'Syncing…', bn: 'সিঙ্ক হচ্ছে…', ar: 'جارٍ المزامنة…' }) },
    synced: { color: c.primary, label: t({ en: 'Up to date', bn: 'হালনাগাদ', ar: 'محدّث' }) },
    idle: { color: c.primary, label: t({ en: 'Up to date', bn: 'হালনাগাদ', ar: 'محدّث' }) },
    offline: { color: c.mutedForeground, label: t({ en: 'Offline — will sync when back online', bn: 'অফলাইন — সংযোগ ফিরলে সিঙ্ক হবে', ar: 'غير متصل — ستتم المزامنة عند العودة' }) },
    paused: { color: c.gold, label: t({ en: 'Paused', bn: 'বিরতিতে', ar: 'متوقفة مؤقتًا' }) },
    error: { color: c.destructive, label: t({ en: 'Couldn’t sync', bn: 'সিঙ্ক করা যায়নি', ar: 'تعذّرت المزامنة' }) },
  }[st as 'syncing'] ?? { color: c.mutedForeground, label: '' }
  const others = s.devices.filter((d) => d.id !== s.deviceId)

  return (
    <Animated.View entering={FadeIn.duration(220)} layout={LinearTransition.springify().damping(18)}>
      <Pad gap={space.md}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Avatar name={s.user.name ?? s.user.email} image={s.user.image} />
          <View style={{ flex: 1 }}>
            <Txt variant="body" weight="bold" numberOfLines={1}>{s.user.name ?? t({ en: 'Signed in', bn: 'সাইন ইন করা', ar: 'تم تسجيل الدخول' })}</Txt>
            {s.user.email ? <Txt variant="caption" tone="muted" numberOfLines={1}>{s.user.email}</Txt> : null}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }} accessibilityLiveRegion="polite">
          <Dot color={statusInfo.color} live={st === 'syncing'} />
          <Txt variant="caption" weight="semi" style={{ color: statusInfo.color }}>{statusInfo.label}</Txt>
          <Txt variant="caption" tone="muted" style={{ marginStart: 'auto', fontVariant: ['tabular-nums'] }}>{ago(s.lastSyncedAt, now, t, n)}</Txt>
        </View>
        {st === 'error' && s.error ? <Txt variant="micro" tone="muted">{s.error}</Txt> : null}
        {st === 'paused' ? (
          <Animated.View entering={FadeInDown.duration(220)} style={{ gap: space.sm, padding: space.md, borderRadius: 14, backgroundColor: c.goldSoft }}>
            <Txt variant="caption" weight="semi">
              {s.pauseReason === 'remote-reset'
                ? t({ en: 'The cloud copy was deleted from another device. Resume to upload this phone’s data again.', bn: 'অন্য ডিভাইস থেকে ক্লাউড কপি মোছা হয়েছে। এই ফোনের ডেটা আবার আপলোড করতে চালু করুন।', ar: 'حُذفت النسخة السحابية من جهاز آخر. استأنف لرفع بيانات هذا الهاتف مجددًا.' })
                : t({ en: 'Sync is paused on this device.', bn: 'এই ডিভাইসে সিঙ্ক বিরতিতে আছে।', ar: 'المزامنة متوقفة على هذا الجهاز.' })}
            </Txt>
            <Button size="sm" kind="gold" icon="refresh" label={t({ en: 'Resume sync', bn: 'সিঙ্ক চালু করুন', ar: 'استئناف المزامنة' })} onPress={() => { haptic.tap(); resumeSync() }} />
          </Animated.View>
        ) : (
          <Button kind="secondary" icon="sync" label={t({ en: 'Sync now', bn: 'এখনই সিঙ্ক', ar: 'زامن الآن' })} loading={busy === 'sync' || st === 'syncing'} disabled={st === 'offline'} onPress={doSync} />
        )}
      </Pad>
      <Divider />
      <Row
        icon="grid"
        label={t({ en: 'Devices', bn: 'ডিভাইস', ar: 'الأجهزة' })}
        sub={others.length ? others.slice(0, 3).map((d) => `${d.name} · ${ago(d.lastSyncedAt, now, t, n)}`).join('\n') : t({ en: 'Only this phone so far', bn: 'এখন পর্যন্ত শুধু এই ফোন', ar: 'هذا الهاتف فقط حتى الآن' })}
        trailing={<View style={pill(c.accent)}><Txt variant="micro" weight="bold" tone="primary">{n(Math.max(1, s.devices.length))}</Txt></View>}
      />
      <Row icon="person" label={t({ en: 'Sign out', bn: 'সাইন আউট', ar: 'تسجيل الخروج' })} onPress={doSignOut} />
      <Row icon="trash" tint={c.destructive} label={t({ en: 'Delete cloud copy', bn: 'ক্লাউড কপি মুছুন', ar: 'حذف النسخة السحابية' })} sub={t({ en: 'Keeps everything on this phone', bn: 'এই ফোনের সব থাকবে', ar: 'يبقى كل شيء على هذا الهاتف' })} onPress={doDelete} trailing={busy === 'delete' ? <InlineLoader color={c.destructive} /> : undefined} />
      <Row icon="trash" tint={c.destructive} label={t({ en: 'Delete account', bn: 'অ্যাকাউন্ট মুছুন', ar: 'حذف الحساب' })} sub={t({ en: 'Permanently removes your account and synced data', bn: 'অ্যাকাউন্ট ও সিঙ্ক করা ডেটা স্থায়ীভাবে মুছে যাবে', ar: 'يحذف حسابك وبياناتك المتزامنة نهائيًا' })} onPress={doDeleteAccount} trailing={busy === 'account' ? <InlineLoader color={c.destructive} /> : undefined} last />
      {err ? (
        <Animated.View entering={FadeInDown.duration(200)} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingHorizontal: space.lg, paddingBottom: space.md }} accessibilityLiveRegion="polite">
          <Glyph name="info" size={14} color={c.destructive} />
          <Txt variant="caption" style={{ color: c.destructive, flex: 1 }}>{err}</Txt>
        </Animated.View>
      ) : null}
    </Animated.View>
  )
}
