import { Stack } from 'expo-router'
import { useStackOptions } from '@/hooks/use-stack-options'
import { useI18n } from '@/hooks/use-i18n'

export default function Layout() {
  const o = useStackOptions()
  const { t } = useI18n()
  return (
    <Stack screenOptions={o}>
      <Stack.Screen name="index" options={{ title: t(TITLE) }} />
    </Stack>
  )
}

const TITLE = { en: 'Quran', bn: 'আল-কুরআন', ar: 'القرآن الكريم' }
