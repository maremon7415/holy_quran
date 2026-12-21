/** The prophets named in the Quran, on one thread, in the order commonly given. */
import { View } from 'react-native'
import { Stack } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { prophets, type Prophet } from '@shared/data/guide'
import { PressableScale } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { DisplayArabic } from '../more/kit'
import { GuideNote } from './bits'
import { Copy, Say, Sources } from './copy'
import { openArticle } from './nav'

export const PROPHETS_TITLE = { en: `The ${prophets.length} prophets named in the Quran`, bn: `কুরআনে নাম আসা ${prophets.length} জন নবী`, ar: 'الأنبياء في القرآن' }

export function ProphetsScreen() {
  const { t, n, lang } = useI18n()
  return (
    <>
      <Stack.Screen options={{ title: t({ en: 'Prophets', bn: 'নবীগণ', ar: 'الأنبياء' }) }} />
      <FlashList
        data={prophets}
        keyExtractor={(p) => p.slug}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: gutter, paddingTop: space.sm, paddingBottom: space.xl, gap: space.sm }}>
            <Say v={{ ...PROPHETS_TITLE, bn: lang === 'bn' ? n(PROPHETS_TITLE.bn) : PROPHETS_TITLE.bn }} display variant="title" weight="bold" accessibilityRole="header" />
            <Copy
              tone="muted"
              d={-1}
              v={{
                en: 'Each story is told only from the Quran and authentic hadith, with the ayahs beside it. We believe in all of them and make no distinction between them. The order is the one commonly given; the Quran states no dates.',
                bn: 'প্রতিটি কাহিনী শুধু কুরআন ও সহীহ হাদিস থেকে, সঙ্গে আয়াত। আমরা সবার ওপর ঈমান রাখি, কারও মধ্যে পার্থক্য করি না। ক্রমটি প্রচলিত; কুরআনে কোনো সন-তারিখ নেই।',
                ar: 'كل قصة من القرآن وصحيح الحديث وحدهما مع آياتها. نؤمن بهم جميعًا ولا نفرّق بين أحد منهم. والترتيب هو المشهور، ولم يذكر القرآن تواريخ.',
              }}
            />
            <Sources refs={['q:2:285', 'q:4:163-165', 'q:40:78']} />
          </View>
        }
        ListFooterComponent={<GuideNote />}
        renderItem={({ item, index }) => <Line p={item} first={index === 0} last={index === prophets.length - 1} />}
      />
    </>
  )
}

function Line({ p, first, last }: { p: Prophet; first: boolean; last: boolean }) {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <PressableScale scaleTo={0.985} accessibilityLabel={`${t(p.name)}. ${t(p.blurb)}`} onPress={() => openArticle('prophet', p.slug)} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: gutter }}>
      <DisplayArabic size={28} style={{ width: 92 }}>
        {p.name.ar}
      </DisplayArabic>
      <View style={{ width: 28, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: 1.5, top: first ? '50%' : 0, bottom: last ? '50%' : 0, backgroundColor: c.gold, opacity: 0.4 }} />
        <View style={{ width: 11, height: 11, borderWidth: 1.5, borderColor: c.gold, backgroundColor: c.background, transform: [{ rotate: '45deg' }] }} />
      </View>
      <View style={{ flex: 1, paddingVertical: space.md + 2, paddingStart: space.sm }}>
        <Say v={p.name} display variant="subheading" weight="semi" />
        <Say v={p.blurb} variant="caption" tone="muted" />
      </View>
    </PressableScale>
  )
}
