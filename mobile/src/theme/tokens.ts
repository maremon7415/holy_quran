/**
 * Design tokens: spacing, radius, type, motion. One source for every screen —
 * screens never invent a margin, a font size or a spring.
 */
import type { WithSpringConfig, WithTimingConfig } from 'react-native-reanimated'
import { Easing } from 'react-native-reanimated'

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const
/** horizontal screen gutter */
export const gutter = 20

export const radius = { sm: 10, md: 14, lg: 20, xl: 24, xxl: 32, pill: 999 } as const

export const font = {
  sans: 'Manrope_500Medium',
  sansRegular: 'Manrope_400Regular',
  sansSemi: 'Manrope_600SemiBold',
  sansBold: 'Manrope_700Bold',
  sansHeavy: 'Manrope_800ExtraBold',
  display: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
  bangla: 'HindSiliguri_400Regular',
  banglaMedium: 'HindSiliguri_500Medium',
  banglaSemi: 'HindSiliguri_600SemiBold',
  banglaBold: 'HindSiliguri_700Bold',
  kufi: 'Amiri_700Bold',
  arabicUi: 'NotoNaskhArabic_500Medium',
  arabicUiBold: 'NotoNaskhArabic_700Bold',
} as const

/** Quran fonts (lineHeight = multiple of fontSize; tall enough that stacked harakat don't clip on Android), keyed like the web reader's `arabicFont` preference (lib/stores/reader.ts). */
export const quranFonts = {
  'amiri-quran': { family: 'AmiriQuran_400Regular', label: 'Amiri Quran', lineHeight: 2.2 },
  scheherazade: { family: 'ScheherazadeNew_400Regular', label: 'Scheherazade', lineHeight: 2.0 },
  'noto-naskh': { family: 'NotoNaskhArabic_400Regular', label: 'Noto Naskh', lineHeight: 1.95 },
  indopak: { family: 'Lateef_400Regular', label: 'Lateef (IndoPak style)', lineHeight: 1.95 },
} as const

export const type = {
  hero: { fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  title: { fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  heading: { fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  subheading: { fontSize: 17, lineHeight: 23, letterSpacing: -0.1 },
  body: { fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  callout: { fontSize: 15, lineHeight: 21, letterSpacing: 0 },
  caption: { fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  micro: { fontSize: 11, lineHeight: 14, letterSpacing: 0.6 },
} as const
export type TypeVariant = keyof typeof type

/**
 * Motion. Springs for anything the finger touches or that moves in space;
 * timing only for opacity/colour. Matches the web (stiffness ~380, damping ~30).
 */
export const spring = {
  /** press feedback, toggles — quick, no overshoot */
  snappy: { damping: 30, stiffness: 420, mass: 0.8 } satisfies WithSpringConfig,
  /** cards, sheets, layout — soft with a hint of life */
  soft: { damping: 26, stiffness: 260, mass: 1 } satisfies WithSpringConfig,
  /** celebratory pops (streak, tasbih milestones) */
  bouncy: { damping: 12, stiffness: 300, mass: 0.9 } satisfies WithSpringConfig,
  /** large surfaces (player expand, hero) */
  gentle: { damping: 32, stiffness: 180, mass: 1 } satisfies WithSpringConfig,
} as const

export const ease = Easing.bezier(0.22, 1, 0.36, 1)
export const timing = {
  fast: { duration: 160, easing: ease } satisfies WithTimingConfig,
  base: { duration: 240, easing: ease } satisfies WithTimingConfig,
  slow: { duration: 420, easing: ease } satisfies WithTimingConfig,
} as const

/** list entrance stagger (ms per item, capped so long lists don't drag) */
export const stagger = (i: number, step = 28, max = 10) => Math.min(i, max) * step

export const pressScale = 0.97
