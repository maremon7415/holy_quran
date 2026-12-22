/** "Keep the whole mushaf on this device": size, progress, cancel. */
import { useEffect } from 'react'
import { Alert, View } from 'react-native'
import { MUSHAF_PAGES } from '@shared/lib/mushaf/layout'
import { Button, Glyph, Txt } from '@/components/ui'
import { formatBytes } from '@/features/downloads/model'
import { onCellular } from '@/features/downloads/manager'
import { cancelMushafDownload, countOffline, downloadMushaf, MUSHAF_BYTES, offlineSupported, useMushafOffline } from '@/features/mushaf/offline'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { Sheet } from '../reader/sheet'

const ERR = {
  offline: { en: 'You are offline. The pages already here are kept; go on when you are connected.', bn: 'আপনি অফলাইনে আছেন। নামানো পৃষ্ঠাগুলো থাকবে; সংযোগ ফিরলে আবার শুরু করুন।', ar: 'أنت غير متصل. الصفحات المنزّلة محفوظة، وتابع عند الاتصال.' },
  space: { en: 'There is not enough free space on this device.', bn: 'ডিভাইসে যথেষ্ট খালি জায়গা নেই।', ar: 'لا توجد مساحة كافية على هذا الجهاز.' },
  network: { en: 'The download stopped. Check your connection and go on from here.', bn: 'ডাউনলোড থেমে গেছে। সংযোগ দেখে এখান থেকেই আবার শুরু করুন।', ar: 'توقف التنزيل. تحقق من الاتصال وتابع من هنا.' },
} as const

export function OfflineSheet({ open, onClose, page }: { open: boolean; onClose: () => void; page: number }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const { pages, bytes, running, error } = useMushafOffline()
  useEffect(() => {
    if (open) countOffline()
  }, [open])
  const have = Math.max(0, pages)
  const done = have >= MUSHAF_PAGES
  const size = (b: number) => formatBytes(b, n)
  const start = async () => {
    haptic.tap()
    const go = () => void downloadMushaf(page)
    if (!(await onCellular())) return go()
    Alert.alert(
      t({ en: 'Use mobile data?', bn: 'মোবাইল ডেটা ব্যবহার করবেন?', ar: 'استخدام بيانات الجوال؟' }),
      t({ en: `About ${size(MUSHAF_BYTES - bytes)} will be downloaded.`, bn: `প্রায় ${size(MUSHAF_BYTES - bytes)} ডাউনলোড হবে।`, ar: `سيتم تنزيل ${size(MUSHAF_BYTES - bytes)} تقريبًا.` }),
      [
        { text: t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }), style: 'cancel' },
        { text: t({ en: 'Download', bn: 'ডাউনলোড', ar: 'تنزيل' }), onPress: go },
      ],
    )
  }
  return (
    <Sheet open={open} onClose={onClose} title={t({ en: 'Read offline', bn: 'অফলাইনে পড়ুন', ar: 'القراءة دون اتصال' })}>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: space.sm, gap: space.lg }}>
        <Txt variant="callout" tone="muted">
          {t({
            en: 'Every page you open stays on this device. Download the rest once, and the whole mushaf opens without internet.',
            bn: 'যে পৃষ্ঠা একবার খোলেন, তা এই ডিভাইসেই থাকে। বাকিগুলো একবার নামিয়ে নিলে পুরো মুসহাফ ইন্টারনেট ছাড়াই খুলবে।',
            ar: 'كل صفحة تفتحها تبقى على هذا الجهاز. نزّل بقية الصفحات مرة واحدة ليُفتح المصحف كله دون إنترنت.',
          })}
        </Txt>
        <View style={{ padding: space.lg, gap: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Glyph name={done ? 'checkCircle' : 'download'} size={26} color={done ? c.primary : c.gold} />
            <View style={{ flex: 1 }}>
              <Txt variant="callout" weight="bold">
                {done
                  ? t({ en: 'The whole mushaf is on this device', bn: 'পুরো মুসহাফ এই ডিভাইসে আছে', ar: 'المصحف كاملًا على هذا الجهاز' })
                  : t({ en: `${n(have)} of ${n(MUSHAF_PAGES)} pages`, bn: `${n(MUSHAF_PAGES)} পৃষ্ঠার মধ্যে ${n(have)}টি আছে`, ar: `${n(have)} من ${n(MUSHAF_PAGES)} صفحة` })}
              </Txt>
              <Txt variant="caption" tone="muted">
                {done ? size(bytes) : have ? `${size(bytes)} / ${size(MUSHAF_BYTES)}` : size(MUSHAF_BYTES)}
              </Txt>
            </View>
          </View>
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: MUSHAF_PAGES, now: have }} style={{ height: 6, borderRadius: 3, backgroundColor: c.muted, overflow: 'hidden' }}>
            <View style={{ width: `${(have / MUSHAF_PAGES) * 100}%`, height: 6, borderRadius: 3, backgroundColor: c.primary }} />
          </View>
          {error && !running ? (
            <Txt variant="caption" tone="danger" accessibilityLiveRegion="polite">
              {t(ERR[error])}
            </Txt>
          ) : null}
        </View>
        {!offlineSupported ? (
          <Txt variant="caption" tone="muted" center>
            {t({ en: 'Downloading works in the app on your phone or tablet.', bn: 'ডাউনলোড ফোন বা ট্যাবলেটের অ্যাপে কাজ করে।', ar: 'التنزيل متاح في التطبيق على هاتفك أو جهازك اللوحي.' })}
          </Txt>
        ) : done ? null : running ? (
          <Button kind="secondary" icon="close" label={t({ en: 'Cancel download', bn: 'ডাউনলোড বাতিল', ar: 'إلغاء التنزيل' })} onPress={cancelMushafDownload} />
        ) : (
          <Button
            icon="download"
            label={`${have > 0 ? t({ en: 'Download the rest', bn: 'বাকিটা ডাউনলোড করুন', ar: 'تنزيل الباقي' }) : t({ en: 'Download', bn: 'ডাউনলোড', ar: 'تنزيل' })} · ${size(Math.max(0, MUSHAF_BYTES - bytes))}`}
            onPress={() => void start()}
          />
        )}
      </View>
    </Sheet>
  )
}
