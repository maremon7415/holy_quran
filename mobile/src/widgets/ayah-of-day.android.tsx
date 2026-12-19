/**
 * Android "Ayah of the day" widget (Glance via expo-widgets). Props carry the next few days' ayahs;
 * the layout picks today's from the clock at render time (Android widgets have no timeline).
 * Isolated widget runtime: no hooks, nothing from module scope.
 */
import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose'
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, openURL, paddingAll } from '@expo/ui/jetpack-compose/modifiers'
import { createWidget, type WidgetEnvironment } from 'expo-widgets'
import type { AyahWidgetDayProps } from '@/features/native/model'

const AyahOfDayWidget = (props: AyahWidgetDayProps, env: WidgetEnvironment) => {
  'widget'
  if (!props?.days?.length) {
    // no data yet: simple fallback, everything inline
    return (
      <Column modifiers={[fillMaxSize(), background('#0c6149'), cornerRadius(26), paddingAll(16), openURL('noorquran://')]}>
        <Text color="#ffffff" maxLines={2} style={{ fontSize: 17, fontWeight: 'bold' }}>
          Open Noor Quran
        </Text>
      </Column>
    )
  }
  const now = Date.now()
  // latest entry that has started (entries are sorted by `from`)
  let a = props.days[0]
  for (const d of props.days) if (d.from <= now) a = d
  if (!a?.colors) return <Text>Open Noor Quran</Text>
  const pal = env.colorScheme === 'dark' ? a.colors.dark : a.colors.light
  const big = false // 4×2 cells (Glance gets no size information here)
  const en = a.lang === 'en'
  return (
    <Column modifiers={[fillMaxSize(), background(pal.card), cornerRadius(26), paddingAll(16), openURL(a.url)]}>
      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
        <Text color={pal.gold} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold', letterSpacing: en ? 1.2 : 0 }}>
          {`✸  ${en ? a.title.toUpperCase() : a.title}`}
        </Text>
        <Text color={pal.muted} maxLines={1} style={{ fontSize: 11, fontWeight: '600' }}>
          {a.famous}
        </Text>
      </Row>
      <Spacer modifiers={[height(10)]} />
      <Text color={pal.arabic} maxLines={big ? 6 : 2} overflow="ellipsis" style={{ fontSize: big ? 24 : 19, textAlign: 'right', lineHeight: big ? 40 : 32 }} modifiers={[fillMaxWidth()]}>
        {a.ar}
      </Text>
      <Spacer modifiers={[height(6)]} />
      <Text color={pal.fg} maxLines={big ? 7 : 2} overflow="ellipsis" style={{ fontSize: big ? 14 : 12.5, textAlign: a.rtl ? 'right' : 'left' }} modifiers={[fillMaxWidth()]}>
        {a.translation}
      </Text>
      <Spacer modifiers={[height(8)]} />
      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
        <Text color={pal.gold} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>
          {a.ref}
        </Text>
        <Text color={pal.gold} maxLines={1} style={{ fontSize: 13, fontWeight: '600' }}>
          {a.surahAr}
        </Text>
      </Row>
    </Column>
  )
}

export default createWidget<AyahWidgetDayProps>('AyahOfDay', AyahOfDayWidget, { empty: true } as never)
