import { THEMES } from '@/components/shell/themes'

/** Page background per theme id (the --background of app/globals.css). */
const COLORS = Object.fromEntries(THEMES.map((t) => [t.id, t.bg])) as Record<string, string>

/** Our own <meta>, placed before the ones Next renders (the browser uses the first that matches), so React never sees its tags changed. */
export function applyThemeColor(theme: string | undefined) {
  const color = theme ? COLORS[theme] : undefined
  let m = document.head.querySelector<HTMLMetaElement>('meta[data-theme-color]')
  if (!color) { m?.remove(); return } // "system": the media-query tags decide
  if (!m) {
    m = document.createElement('meta')
    m.name = 'theme-color'
    m.dataset.themeColor = ''
    document.head.prepend(m)
  }
  m.content = color
}

/** The same before the first paint. */
export const themeColorScript = `(function(){try{var c=${JSON.stringify(COLORS)}[localStorage.getItem('theme')];if(c){var m=document.createElement('meta');m.name='theme-color';m.dataset.themeColor='';m.content=c;document.head.prepend(m)}}catch(e){}})();`
