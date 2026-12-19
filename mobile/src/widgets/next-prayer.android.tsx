/**
 * Android "Next prayer" home-screen widget (Glance via expo-widgets). Android widgets have no timeline,
 * so the props carry every upcoming time (~3 days) and the layout picks "next" from the clock each time
 * it renders (app foreground, the periodic background refresh, resize, reboot) — it can never show a
 * prayer that has already passed as "next" for longer than one refresh.
 *
 * Layout: 4×2 cells (fixed size — Glance gets no size information here): the hero on the start side,
 * the following four prayers on the end side.
 *
 * Runs in the widget's isolated runtime: no hooks, nothing from module scope, every helper inside.
 */
import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose'
import { background, cornerRadius, fillMaxHeight, fillMaxSize, fillMaxWidth, height, openURL, padding, paddingAll, width } from '@expo/ui/jetpack-compose/modifiers'
import { createWidget, type WidgetEnvironment } from 'expo-widgets'
import type { PrayerWidgetProps } from '@/features/native/model'

const NextPrayerWidget = (props: PrayerWidgetProps, env: WidgetEnvironment) => {
  'widget'
  if (!props?.colors || !props?.upcoming) {
    // no data yet: simple fallback, everything inline
    return (
      <Column modifiers={[fillMaxSize(), background('#0c6149'), cornerRadius(26), paddingAll(16), openURL('noorquran://')]}>
        <Text color="#ffffff" maxLines={2} style={{ fontSize: 17, fontWeight: 'bold' }}>
          Open Noor Quran
        </Text>
      </Column>
    )
  }
  const pal = env.colorScheme === 'dark' ? props.colors.dark : props.colors.light
  const now = Date.now()
  const upcoming = props.upcoming.filter((s) => s.at > now)
  const next = upcoming[0] ?? null
  const soon = !!next && next.at - now <= 30 * 60000
  const en = props.lang === 'en'
  const root = [fillMaxSize(), background(pal.hero[1]), cornerRadius(26), paddingAll(16), openURL(props.url)]

  if (props.state === 'noLocation' || !next) {
    return (
      <Column modifiers={root}>
        <Text color={pal.heroGold} style={{ fontSize: 16, fontWeight: 'bold' }}>
          ✸
        </Text>
        <Spacer modifiers={[height(8)]} />
        <Text color={pal.heroFg} maxLines={2} style={{ fontSize: 17, fontWeight: 'bold' }}>
          {props.state === 'noLocation' ? props.t.noLocation : props.t.title}
        </Text>
        <Text color={pal.heroMuted} maxLines={3} style={{ fontSize: 12 }}>
          {props.state === 'noLocation' ? props.t.noLocationHint : props.t.stale}
        </Text>
      </Column>
    )
  }

  const eyebrow = `✸  ${soon ? props.t.soon : props.t.next}`
  // the four prayers after `next` (sunrise is only ever shown as "next", like the app's hero)
  const rows = [next, ...upcoming.slice(1).filter((s) => s.key !== 'sunrise')].slice(0, 5)

  return (
    <Row modifiers={root} horizontalArrangement="spaceBetween" verticalAlignment="top">
      <Column modifiers={[fillMaxHeight()]}>
        <Text color={pal.heroGold} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold', letterSpacing: en ? 1.2 : 0 }}>
          {en ? eyebrow.toUpperCase() : eyebrow}
        </Text>
        <Spacer modifiers={[height(8)]} />
        <Text color={pal.heroFg} maxLines={1} style={{ fontSize: 28, fontWeight: 'bold', fontFamily: 'serif' }}>
          {next.name}
        </Text>
        <Text color={soon ? pal.heroGold : pal.heroMuted} maxLines={1} style={{ fontSize: 15, fontWeight: '600' }}>
          {next.time}
        </Text>
        <Spacer modifiers={[height(10)]} />
        <Text color={pal.heroMuted} maxLines={1} style={{ fontSize: 11 }}>
          {props.city ? `${props.city}` : ''}
        </Text>
        <Text color={pal.heroMuted} maxLines={1} style={{ fontSize: 11 }}>
          {props.hijri}
        </Text>
      </Column>
      <Column modifiers={[width(132), fillMaxHeight(), background(pal.heroTrack), cornerRadius(18), padding(12, 8, 12, 8)]}>
        {rows.slice(1).map((r) => (
          <Row key={`${r.key}-${r.at}`} modifiers={[fillMaxWidth(), padding(0, 3, 0, 3)]} horizontalArrangement="spaceBetween">
            <Text color={pal.heroMuted} maxLines={1} style={{ fontSize: 12.5, fontWeight: '500' }}>
              {r.name}
            </Text>
            <Text color={pal.heroFg} maxLines={1} style={{ fontSize: 12.5, fontWeight: '600' }}>
              {r.time}
            </Text>
          </Row>
        ))}
      </Column>
    </Row>
  )
}

export default createWidget<PrayerWidgetProps>('NextPrayer', NextPrayerWidget, { empty: true } as never)
