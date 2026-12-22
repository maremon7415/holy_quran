import { Stack, router } from 'expo-router'
import { useDetailOptions, useStackOptions } from '@/hooks/use-stack-options'
import { useI18n } from '@/hooks/use-i18n'
import { IconButton } from '@/components/ui'

/** a screen opened from another tab still has this tab's first screen under it (push with `withAnchor`) */
export const unstable_settings = { anchor: 'index' }

export default function Layout() {
  const o = useStackOptions()
  const sub = useDetailOptions()
  const { t } = useI18n()
  return (
    <Stack screenOptions={o}>
      <Stack.Screen
        name="index"
        options={{
          title: t({ en: 'Journey', bn: 'যাত্রা', ar: 'رحلتي' }),
          headerRight: () => <IconButton icon="settings" tone="clear" size={36} label={t({ en: 'Settings', bn: 'সেটিংস', ar: 'الإعدادات' })} onPress={() => router.push('/settings')} />,
        }}
      />
      <Stack.Screen name="surahs" options={{ title: t({ en: 'Surah progress', bn: 'সূরার অগ্রগতি', ar: 'تقدم السور' }), ...sub }} />
    </Stack>
  )
}
