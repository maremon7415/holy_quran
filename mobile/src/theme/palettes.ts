/**
 * Colour palettes — the same six themes as noorquran.io (app/globals.css), so a user
 * who switches between the site and the app sees the same Pearl/Parchment/Sepia/Dusk/Midnight/Black.
 * Components read these through `useTheme().c`; never hard-code hex in a component.
 */
export type ThemeName = 'light' | 'sand' | 'paper' | 'dusk' | 'dark' | 'black'
export type ThemePref = ThemeName | 'system'

export interface Palette {
  name: ThemeName
  dark: boolean
  background: string
  foreground: string
  card: string
  popover: string
  primary: string
  primaryForeground: string
  secondary: string
  muted: string
  mutedForeground: string
  accent: string
  accentForeground: string
  destructive: string
  border: string
  gold: string
  goldSoft: string
  arabic: string
  highlight: string
  wordActive: string
  glow: string
  patternOpacity: number
  /** rgb triplet used to build soft shadows */
  shadow: string
  /** hero gradient stops (top → bottom) */
  hero: [string, string, string]
}

export const palettes: Record<ThemeName, Palette> = {
  light: {
    name: 'light',
    dark: false,
    background: '#f8f7f3',
    foreground: '#15211d',
    card: '#ffffff',
    popover: '#ffffff',
    primary: '#0c6149',
    primaryForeground: '#ffffff',
    secondary: '#eef0eb',
    muted: '#efeee9',
    mutedForeground: '#56635e',
    accent: '#e7f2ec',
    accentForeground: '#0b4a38',
    destructive: '#c2410c',
    border: '#e3e2db',
    gold: '#7a5712',
    goldSoft: '#f6ecd3',
    arabic: '#10201a',
    highlight: 'rgba(12, 97, 73, 0.1)',
    wordActive: '#0c6149',
    glow: 'rgba(12, 97, 73, 0.18)',
    patternOpacity: 0.05,
    shadow: '30,40,35',
    hero: ['#0f6a50', '#0b5240', '#083d30'],
  },
  sand: {
    name: 'sand',
    dark: false,
    background: '#f3ead6',
    foreground: '#3a2e1f',
    card: '#faf4e4',
    popover: '#fbf6e9',
    primary: '#285c43',
    primaryForeground: '#fffaf0',
    secondary: '#ebe0c6',
    muted: '#ece2ca',
    mutedForeground: '#5f523b',
    accent: '#e6dcc0',
    accentForeground: '#2f4f3c',
    destructive: '#b4410c',
    border: '#dccfb0',
    gold: '#6f4c0f',
    goldSoft: '#efdfb9',
    arabic: '#2b1f12',
    highlight: 'rgba(148, 102, 27, 0.12)',
    wordActive: '#6f4c0f',
    glow: 'rgba(148, 102, 27, 0.2)',
    patternOpacity: 0.07,
    shadow: '80,60,30',
    hero: ['#3a6b4f', '#2c563f', '#21432f'],
  },
  /** Sepia / Paper: low-glare warm paper. Body 9:1, muted 5.6:1, primary 5.2:1 on background (WCAG AA) */
  paper: {
    name: 'paper',
    dark: false,
    background: '#e9dcc2',
    foreground: '#43321f',
    card: '#f2e8d2',
    popover: '#f4ecd9',
    primary: '#4a5f35',
    primaryForeground: '#fbf3e0',
    secondary: '#e0d2b5',
    muted: '#e2d5ba',
    mutedForeground: '#65503a',
    accent: '#dccdad',
    accentForeground: '#3a4a2b',
    destructive: '#a33a0a',
    border: '#cfbf9f',
    gold: '#7a4f10',
    goldSoft: '#e6d3a8',
    arabic: '#33241a',
    highlight: 'rgba(122, 79, 16, 0.14)',
    wordActive: '#7a4f10',
    glow: 'rgba(122, 79, 16, 0.2)',
    patternOpacity: 0.06,
    shadow: '67,50,31',
    hero: ['#4f6a3f', '#3f5632', '#2f4226'],
  },
  dusk: {
    name: 'dusk',
    dark: true,
    background: '#232c31',
    foreground: '#e7ecee',
    card: '#2b363c',
    popover: '#2e3a40',
    primary: '#8ad8b8',
    primaryForeground: '#10241d',
    secondary: '#33414a',
    muted: '#303c43',
    mutedForeground: '#a7b4ba',
    accent: '#34474a',
    accentForeground: '#d5f3e6',
    destructive: '#f28b5b',
    border: '#3b4950',
    gold: '#e2bd72',
    goldSoft: '#4a4230',
    arabic: '#f2f5f4',
    highlight: 'rgba(127, 209, 176, 0.12)',
    wordActive: '#e2bd72',
    glow: 'rgba(127, 209, 176, 0.18)',
    patternOpacity: 0.06,
    shadow: '0,0,0',
    hero: ['#2f4a48', '#283c3d', '#232f33'],
  },
  dark: {
    name: 'dark',
    dark: true,
    background: '#0a110f',
    foreground: '#e9f1ed',
    card: '#111a17',
    popover: '#131d1a',
    primary: '#5ed3a4',
    primaryForeground: '#04150f',
    secondary: '#18231f',
    muted: '#16201d',
    mutedForeground: '#95a8a0',
    accent: '#15291f',
    accentForeground: '#b9f0d8',
    destructive: '#f28b5b',
    border: '#22302b',
    gold: '#e6c27a',
    goldSoft: '#2f2a1c',
    arabic: '#f4f7f5',
    highlight: 'rgba(94, 211, 164, 0.1)',
    wordActive: '#e6c27a',
    glow: 'rgba(94, 211, 164, 0.16)',
    patternOpacity: 0.05,
    shadow: '0,0,0',
    hero: ['#123b2f', '#0d2a22', '#0a1a15'],
  },
  black: {
    name: 'black',
    dark: true,
    background: '#000000',
    foreground: '#ececec',
    card: '#0b0b0b',
    popover: '#101010',
    primary: '#4fd29c',
    primaryForeground: '#001a0f',
    secondary: '#141414',
    muted: '#121212',
    mutedForeground: '#8f8f8f',
    accent: '#0d1f17',
    accentForeground: '#b9f0d8',
    destructive: '#f28b5b',
    border: '#1f1f1f',
    gold: '#d9b56a',
    goldSoft: '#221d12',
    arabic: '#ffffff',
    highlight: 'rgba(79, 210, 156, 0.09)',
    wordActive: '#d9b56a',
    glow: 'rgba(79, 210, 156, 0.12)',
    patternOpacity: 0.04,
    shadow: '0,0,0',
    hero: ['#0b2a1f', '#061a13', '#000000'],
  },
}

export const themeLabels: Record<ThemePref, { en: string; bn: string; ar: string }> = {
  system: { en: 'Automatic', bn: 'স্বয়ংক্রিয়', ar: 'تلقائي' },
  light: { en: 'Pearl', bn: 'মুক্তা', ar: 'لؤلؤي' },
  sand: { en: 'Parchment', bn: 'পার্চমেন্ট', ar: 'رَقّ' },
  paper: { en: 'Sepia', bn: 'সেপিয়া', ar: 'سيبيا' },
  dusk: { en: 'Dusk', bn: 'গোধূলি', ar: 'غسق' },
  dark: { en: 'Midnight', bn: 'মধ্যরাত', ar: 'منتصف الليل' },
  black: { en: 'Black (OLED)', bn: 'কালো (OLED)', ar: 'أسود' },
}
