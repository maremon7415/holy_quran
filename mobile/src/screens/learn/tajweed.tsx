import { Text } from 'react-native'
import { useTheme } from '@/theme/theme'
import { ArabicText } from '../more/kit'

/** Quran.com tajweed class → colour (same palette as the web reader and learn pages). */
const LIGHT: Record<string, string> = {
  ham_wasl: '#9aa0a6', slnt: '#9aa0a6', laam_shamsiyah: '#9aa0a6',
  madda_normal: '#537fff', madda_permissible: '#4050ff', madda_necessary: '#000eaf', madda_obligatory: '#2144c1',
  qalaqah: '#dd0008', ikhafa_shafawi: '#9400a8', ikhafa: '#9400a8', iqlab: '#26bffd',
  idgham_shafawi: '#58b800', idgham_ghunnah: '#58b800', idgham_wo_ghunnah: '#169777', idgham_mutajanisayn: '#169777', idgham_mutaqaribayn: '#169777',
  ghunnah: '#ff7e1e', izhar: '#d97706', izhar_shafawi: '#d97706', qamariyyah: '#0d9488', tafkheem: '#ea580c', tarqeeq: '#2563eb', waqf: '#dc2626',
}
const DARK: Record<string, string> = {
  ...LIGHT,
  madda_necessary: '#6f7bff', madda_obligatory: '#6f9bff', madda_permissible: '#7d8aff', madda_normal: '#7fa0ff', qalaqah: '#ff5a60',
  ikhafa: '#d17bf0', ikhafa_shafawi: '#d17bf0', izhar: '#fbbf24', izhar_shafawi: '#fbbf24', qamariyyah: '#2dd4bf', tarqeeq: '#6ea8ff', waqf: '#f87171',
}
export const tajweedColor = (cls: string, dark: boolean) => (dark ? DARK : LIGHT)[cls]

export interface Span {
  text: string
  cls?: string
}
/** `<tajweed class="x">…</tajweed>` markup → spans (tiny parser; the markup is never nested). */
export function parseTajweed(html: string): Span[] {
  const out: Span[] = []
  const re = /<tajweed class="?([a-z_]+)"?>([\s\S]*?)<\/tajweed>/g
  let last = 0
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (m.index > last) out.push({ text: html.slice(last, m.index) })
    out.push({ text: m[2], cls: m[1] })
    last = m.index + m[0].length
  }
  if (last < html.length) out.push({ text: html.slice(last) })
  return out.map((s) => ({ ...s, text: s.text.replace(/<[^>]+>/g, '') }))
}

/** Arabic text with tajweed colouring from the Quran.com markup. */
export function TajweedText({ html, size = 28, center }: { html: string; size?: number; center?: boolean }) {
  const { dark } = useTheme()
  const spans = parseTajweed(html)
  return (
    <ArabicText size={size} center={center} selectable>
      {spans.map((s, i) => (
        <Text key={i} style={s.cls && tajweedColor(s.cls, dark) ? { color: tajweedColor(s.cls, dark) } : undefined}>
          {s.text}
        </Text>
      ))}
    </ArabicText>
  )
}
