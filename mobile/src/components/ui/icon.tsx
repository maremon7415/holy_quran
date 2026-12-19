import { Image, type ImageStyle } from 'expo-image'
import type { StyleProp } from 'react-native'

/** The custom PNG icon set shared with noorquran.io (public/icons/ui). Full-colour art. */
const ICONS = {
  quran: require('@/assets/icons/quran.png'),
  read: require('@/assets/icons/read.png'),
  listen: require('@/assets/icons/listen.png'),
  hifz: require('@/assets/icons/hifz.png'),
  tafsir: require('@/assets/icons/tafsir.png'),
  dua: require('@/assets/icons/dua.png'),
  names: require('@/assets/icons/names.png'),
  topics: require('@/assets/icons/topics.png'),
  prayer: require('@/assets/icons/prayer.png'),
  qibla: require('@/assets/icons/qibla.png'),
  calendar: require('@/assets/icons/calendar.png'),
  tasbih: require('@/assets/icons/tasbih.png'),
  bookmark: require('@/assets/icons/bookmark.png'),
  journey: require('@/assets/icons/journey.png'),
  search: require('@/assets/icons/search.png'),
  settings: require('@/assets/icons/settings.png'),
  home: require('@/assets/icons/home.png'),
  mosque: require('@/assets/icons/mosque.png'),
  crescent: require('@/assets/icons/crescent.png'),
  share: require('@/assets/icons/share.png'),
  sparkle: require('@/assets/icons/sparkle.png'),
  heart: require('@/assets/icons/heart.png'),
  khatam: require('@/assets/icons/khatam.png'),
  kaaba: require('@/assets/icons/kaaba.png'),
  lantern: require('@/assets/icons/lantern.png'),
  hands: require('@/assets/icons/hands.png'),
  clock: require('@/assets/icons/clock.png'),
  chart: require('@/assets/icons/chart.png'),
  streak: require('@/assets/icons/streak.png'),
  juz: require('@/assets/icons/juz.png'),
  play: require('@/assets/icons/play.png'),
  mic: require('@/assets/icons/mic.png'),
  moon: require('@/assets/icons/moon.png'),
  sun: require('@/assets/icons/sun.png'),
  language: require('@/assets/icons/language.png'),
  user: require('@/assets/icons/user.png'),
  word: require('@/assets/icons/word.png'),
  tajweed: require('@/assets/icons/tajweed.png'),
  note: require('@/assets/icons/note.png'),
  focus: require('@/assets/icons/focus.png'),
  info: require('@/assets/icons/info.png'),
  image: require('@/assets/icons/image.png'),
  copy: require('@/assets/icons/copy.png'),
  repeat: require('@/assets/icons/repeat.png'),
} as const

export type IconName = keyof typeof ICONS

export function Icon({ name, size = 28, style }: { name: IconName; size?: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={ICONS[name]} style={[{ width: size, height: size }, style]} contentFit="contain" transition={0} accessible={false} />
}
