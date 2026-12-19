import { SymbolView } from 'expo-symbols'
import type { StyleProp, ViewStyle } from 'react-native'
import { useTheme } from '@/theme/theme'

/**
 * Small utility glyphs (chevrons, play/pause, close…): SF Symbols on iOS, Material Symbols
 * on Android/web. Illustrative icons use <Icon> (the PNG art set) instead.
 */
const G = {
  'chevron.right': { ios: 'chevron.right', android: 'chevron_right' },
  'chevron.left': { ios: 'chevron.left', android: 'chevron_left' },
  'chevron.down': { ios: 'chevron.down', android: 'expand_more' },
  close: { ios: 'xmark', android: 'close' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  pause: { ios: 'pause.fill', android: 'pause' },
  next: { ios: 'forward.fill', android: 'skip_next' },
  prev: { ios: 'backward.fill', android: 'skip_previous' },
  search: { ios: 'magnifyingglass', android: 'search' },
  bookmark: { ios: 'bookmark', android: 'bookmark' },
  'bookmark.fill': { ios: 'bookmark.fill', android: 'bookmark_added' },
  share: { ios: 'square.and.arrow.up', android: 'share' },
  copy: { ios: 'doc.on.doc', android: 'content_copy' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  settings: { ios: 'gearshape', android: 'settings' },
  text: { ios: 'textformat.size', android: 'format_size' },
  check: { ios: 'checkmark', android: 'check' },
  heart: { ios: 'heart', android: 'favorite' },
  'heart.fill': { ios: 'heart.fill', android: 'favorite' },
  location: { ios: 'location.fill', android: 'my_location' },
  bell: { ios: 'bell', android: 'notifications' },
  'bell.fill': { ios: 'bell.fill', android: 'notifications_active' },
  repeat: { ios: 'repeat', android: 'repeat' },
  speed: { ios: 'gauge.with.dots.needle.67percent', android: 'speed' },
  moon: { ios: 'moon.stars.fill', android: 'bedtime' },
  sun: { ios: 'sun.max.fill', android: 'light_mode' },
  sync: { ios: 'arrow.triangle.2.circlepath', android: 'sync' },
  download: { ios: 'arrow.down.circle', android: 'download' },
  globe: { ios: 'globe', android: 'language' },
  info: { ios: 'info.circle', android: 'info' },
  plus: { ios: 'plus', android: 'add' },
  minus: { ios: 'minus', android: 'remove' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome' },
  book: { ios: 'book', android: 'menu_book' },
  list: { ios: 'list.bullet', android: 'list' },
  grid: { ios: 'square.grid.2x2', android: 'grid_view' },
  compass: { ios: 'location.north.line.fill', android: 'explore' },
  waveform: { ios: 'waveform', android: 'graphic_eq' },
  person: { ios: 'person.crop.circle', android: 'account_circle' },
  trash: { ios: 'trash', android: 'delete' },
  flame: { ios: 'flame.fill', android: 'local_fire_department' },
  clock: { ios: 'clock', android: 'schedule' },
  arrowUp: { ios: 'arrow.up', android: 'arrow_upward' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo' },
  reset: { ios: 'arrow.counterclockwise', android: 'restart_alt' },
  clear: { ios: 'xmark.circle.fill', android: 'cancel' },
  offline: { ios: 'wifi.slash', android: 'wifi_off' },
  link: { ios: 'link', android: 'link' },
  'chevron.up': { ios: 'chevron.up', android: 'expand_less' },
  quote: { ios: 'quote.opening', android: 'format_quote' },
  star: { ios: 'star.fill', android: 'star' },
  trophy: { ios: 'trophy.fill', android: 'emoji_events' },
  'arrow.right': { ios: 'arrow.right', android: 'arrow_forward' },
  eye: { ios: 'eye', android: 'visibility' },
  eyeOff: { ios: 'eye.slash', android: 'visibility_off' },
  lock: { ios: 'lock.fill', android: 'lock' },
  external: { ios: 'arrow.up.right', android: 'north_east' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh' },
  calendar: { ios: 'calendar', android: 'calendar_month' },
  speaker: { ios: 'speaker.wave.2.fill', android: 'volume_up' },
  mappin: { ios: 'mappin.and.ellipse', android: 'location_on' },
  sunrise: { ios: 'sunrise.fill', android: 'wb_twilight' },
  'bell.slash': { ios: 'bell.slash', android: 'notifications_off' },
  shuffle: { ios: 'shuffle', android: 'shuffle' },
} as const
export type GlyphName = keyof typeof G

export function Glyph({ name, size = 18, color, weight, style }: { name: GlyphName; size?: number; color?: string; weight?: 'regular' | 'medium' | 'semibold' | 'bold'; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const n = G[name]
  return (
    <SymbolView
      name={{ ios: n.ios, android: n.android, web: n.android } as never}
      size={size}
      tintColor={color ?? c.foreground}
      weight={weight ? ({ ios: weight } as never) : undefined}
      style={style}
    />
  )
}
