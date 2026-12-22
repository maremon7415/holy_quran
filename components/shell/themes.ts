/** The six reading themes. Plain data, usable on the server. */
export const THEMES = [
  { id: 'light', name: { en: 'Pearl', bn: 'মুক্তা', ar: 'لؤلؤ' }, bg: '#f8f7f3', fg: '#15211d', accent: '#0e6b51' },
  { id: 'sand', name: { en: 'Parchment', bn: 'পার্চমেন্ট', ar: 'رَقّ' }, bg: '#f3ead6', fg: '#3a2e1f', accent: '#94661b' },
  { id: 'paper', name: { en: 'Sepia', bn: 'সেপিয়া', ar: 'سيبيا' }, bg: '#e9dcc2', fg: '#43321f', accent: '#4a5f35' },
  { id: 'dusk', name: { en: 'Dusk', bn: 'গোধূলি', ar: 'غسق' }, bg: '#232c31', fg: '#e7ecee', accent: '#7fd1b0' },
  { id: 'dark', name: { en: 'Midnight', bn: 'মধ্যরাত', ar: 'منتصف الليل' }, bg: '#0a110f', fg: '#e9f1ed', accent: '#5ed3a4' },
  { id: 'black', name: { en: 'Pure Black', bn: 'কালো', ar: 'أسود خالص' }, bg: '#000000', fg: '#ececec', accent: '#d9b56a' },
] as const

export const THEME_IDS = THEMES.map((t) => t.id) as unknown as string[]
