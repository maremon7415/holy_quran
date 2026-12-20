import { highlightSegments } from '@/lib/quran/search-core'

/**
 * Search-result text with the matched terms wrapped in <mark>. Segments are slices of the original
 * string rendered as React text nodes, so nothing the user typed is ever interpreted as HTML.
 */
export function SearchMarked({ text, query, exact }: { text: string; query: string; exact?: boolean }) {
  return (
    <>
      {highlightSegments(text, query, exact).map((s, i) =>
        s.hit ? <mark key={i} className="rounded bg-gold/25 px-0.5 text-foreground">{s.text}</mark> : <span key={i}>{s.text}</span>,
      )}
    </>
  )
}
