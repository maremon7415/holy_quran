/**
 * Quran.com tajweed HTML (`<tajweed class=rule>…</tajweed>`) → flat coloured segments for nested
 * <Text>. Rules can span word boundaries, so we never split by word here. Colours mirror the web
 * (app/globals.css + the dim-theme fixes in app/reader.css).
 */
export interface TajweedSeg {
  text: string
  rule: string | null
}

const decode = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")

export function parseTajweed(html: string): TajweedSeg[] {
  const clean = html.replace(/<span class=["']?end["']?>[^<]*<\/span>/g, '').trim()
  const out: TajweedSeg[] = []
  const re = /<tajweed class=["']?([\w-]+)["']?>([\s\S]*?)<\/tajweed>|<[^>]+>|([^<]+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(clean))) {
    if (m[1] != null) out.push({ text: decode(m[2].replace(/<[^>]+>/g, '')), rule: m[1] })
    else if (m[3] != null) out.push({ text: decode(m[3]), rule: null })
  }
  // merge neighbours with the same rule (fewer Text nodes)
  const merged: TajweedSeg[] = []
  for (const s of out) {
    const last = merged[merged.length - 1]
    if (last && last.rule === s.rule) last.text += s.text
    else merged.push({ ...s })
  }
  return merged
}

const LIGHT: Record<string, string> = {
  ham_wasl: '#9aa0a6',
  slnt: '#9aa0a6',
  laam_shamsiyah: '#9aa0a6',
  madda_normal: '#537fff',
  madda_permissible: '#4050ff',
  madda_necessary: '#000eaf',
  madda_obligatory: '#2144c1',
  qalaqah: '#dd0008',
  ikhafa_shafawi: '#9400a8',
  ikhafa: '#9400a8',
  iqlab: '#26bffd',
  idgham_shafawi: '#58b800',
  idgham_ghunnah: '#58b800',
  idgham_wo_ghunnah: '#169777',
  idgham_mutajanisayn: '#169777',
  idgham_mutaqaribayn: '#169777',
  ghunnah: '#ff7e1e',
}
const DARK: Record<string, string> = {
  ...LIGHT,
  ham_wasl: '#8a9096',
  slnt: '#8a9096',
  laam_shamsiyah: '#8a9096',
  madda_necessary: '#8b95ff',
  madda_obligatory: '#6f8cff',
  madda_permissible: '#7c87ff',
  madda_normal: '#7d9bff',
  qalaqah: '#ff5a5f',
  ikhafa: '#d77bff',
  ikhafa_shafawi: '#d77bff',
  idgham_wo_ghunnah: '#3fd0a8',
  idgham_mutajanisayn: '#3fd0a8',
  idgham_mutaqaribayn: '#3fd0a8',
}

export const tajweedColor = (rule: string | null, dark: boolean) => (rule ? (dark ? DARK : LIGHT)[rule] : undefined)

/** Legend (same order/labels as the web's lib/reader/tajweed.ts) with theme-aware colours. */
export { tajweedLegend } from '@shared/lib/reader/tajweed'
