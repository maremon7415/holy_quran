/**
 * Tiny, allow-list HTML → blocks parser for Quran.com rich text (tafsir, chapter info).
 * Not a general HTML engine: it understands headings, paragraphs, lists, blockquotes, line
 * breaks and b/strong/i/em/sup; everything else is unwrapped to its text. Scripts, styles and
 * attributes are dropped, so nothing from the network can inject behaviour.
 */
export interface Run {
  text: string
  bold?: boolean
  italic?: boolean
  sup?: boolean
  /** contains Arabic script → render with an Arabic face, RTL */
  ar?: boolean
}
export interface Block {
  kind: 'p' | 'h1' | 'h2' | 'h3' | 'li' | 'quote'
  runs: Run[]
  /** whole block is Arabic */
  rtl?: boolean
}

const ENT: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', mdash: '—', ndash: '–' }
const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&(\w+);/g, (m, n) => ENT[n] ?? m)

const AR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const AR_ONLY = /^[\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\d().,:;«»"'\-–—!؟،؛*]+$/

const BLOCK: Record<string, Block['kind']> = { p: 'p', div: 'p', h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h3', h5: 'h3', h6: 'h3', li: 'li', blockquote: 'quote' }

export function parseHtml(html: string | null | undefined): Block[] {
  if (!html) return []
  const src = html.replace(/<(script|style|iframe|object|svg|math|template|noscript)[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '')
  const blocks: Block[] = []
  let cur: Block | null = null
  let bold = 0
  let italic = 0
  let sup = 0
  const kindStack: Block['kind'][] = []
  const open = (kind: Block['kind']) => {
    flush()
    cur = { kind, runs: [] }
  }
  const flush = () => {
    if (cur && cur.runs.some((r) => r.text.trim())) {
      // trim edges, collapse whitespace
      cur.runs = cur.runs.map((r) => ({ ...r, text: r.text.replace(/\s+/g, ' ') })).filter((r) => r.text)
      const first = cur.runs[0]
      const last = cur.runs[cur.runs.length - 1]
      first.text = first.text.replace(/^\s+/, '')
      last.text = last.text.replace(/\s+$/, '')
      const all = cur.runs.map((r) => r.text).join('')
      cur.rtl = AR_ONLY.test(all) && AR.test(all)
      blocks.push(cur)
    }
    cur = null
  }
  const push = (text: string) => {
    if (!text) return
    if (!cur) cur = { kind: kindStack[kindStack.length - 1] ?? 'p', runs: [] }
    const t = decode(text)
    // split Arabic and non-Arabic stretches so each gets the right face
    const parts = t.split(/([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s()«»،؛؟.:]*)/)
    for (const p of parts) {
      if (!p) continue
      cur.runs.push({ text: p, bold: bold > 0 || undefined, italic: italic > 0 || undefined, sup: sup > 0 || undefined, ar: AR.test(p) || undefined })
    }
  }
  const re = /<\/?([a-z0-9]+)\b[^>]*>|([^<]+)/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) {
    if (m[2] != null) {
      push(m[2])
      continue
    }
    const tag = m[1].toLowerCase()
    const closing = m[0][1] === '/'
    if (tag === 'br') {
      if (cur) push('\n')
      continue
    }
    if (BLOCK[tag]) {
      if (closing) {
        flush()
        kindStack.pop()
      } else {
        kindStack.push(BLOCK[tag])
        open(BLOCK[tag])
      }
      continue
    }
    if (tag === 'b' || tag === 'strong') bold += closing ? -1 : 1
    else if (tag === 'i' || tag === 'em') italic += closing ? -1 : 1
    else if (tag === 'sup') sup += closing ? -1 : 1
    bold = Math.max(0, bold)
    italic = Math.max(0, italic)
    sup = Math.max(0, sup)
  }
  flush()
  return blocks
}

/** Plain text (for copy/share). */
export const blocksToText = (b: Block[]) => b.map((x) => x.runs.map((r) => r.text).join('')).join('\n\n')
