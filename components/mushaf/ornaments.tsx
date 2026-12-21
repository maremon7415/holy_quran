/** Original line ornaments of the book: drawn with currentColor so every theme tints them. */

/** Closing ornament of a surah banner: an eight-point star inside a pointed medallion. */
export function BannerEnd({ flip = false }: { flip?: boolean }) {
  return (
    <svg className="m-ban-end" viewBox="0 0 120 100" fill="none" stroke="currentColor" aria-hidden style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M4 6H70C84 6 84 26 98 34C110 41 116 46 116 50C116 54 110 59 98 66C84 74 84 94 70 94H4Z" fill="var(--m-tint)" strokeWidth="2.2" />
      <path d="M10 12H66C78 12 79 30 92 38C102 44 108 48 108 50C108 52 102 56 92 62C79 70 78 88 66 88H10Z" strokeWidth="1" opacity=".7" />
      <g transform="translate(48 50)" strokeWidth="1.8">
        <rect x="-19" y="-19" width="38" height="38" />
        <rect x="-19" y="-19" width="38" height="38" transform="rotate(45)" />
        <circle r="13.5" />
        <path d="M0-13.5C5-7 5-5 0 0C-5-5-5-7 0-13.5ZM0 13.5C5 7 5 5 0 0C-5 5-5 7 0 13.5ZM-13.5 0C-7-5-5-5 0 0C-5 5-7 5-13.5 0ZM13.5 0C7-5 5-5 0 0C5 5 7 5 13.5 0Z" fill="currentColor" fillOpacity=".28" strokeWidth="1.2" />
      </g>
      <g strokeWidth="1.3" opacity=".85">
        <path d="M14 18C22 18 27 22 27 30C19 30 14 26 14 18ZM14 82C22 82 27 78 27 70C19 70 14 74 14 82Z" fill="currentColor" fillOpacity=".25" />
        <path d="M70 26C74 32 78 36 86 41M70 74C74 68 78 64 86 59" />
      </g>
    </svg>
  )
}

/** Corner piece of the page frame. */
export function Corner({ className }: { className: string }) {
  return (
    <svg className={`m-corner ${className}`} viewBox="0 0 40 40" fill="none" stroke="currentColor" aria-hidden>
      <rect x="1.5" y="1.5" width="37" height="37" fill="var(--m-paper)" strokeWidth="1.6" />
      <g transform="translate(20 20)" strokeWidth="1.5">
        <rect x="-10.5" y="-10.5" width="21" height="21" fill="var(--m-tint)" />
        <rect x="-10.5" y="-10.5" width="21" height="21" transform="rotate(45)" fill="var(--m-tint)" />
        <circle r="4.4" fill="currentColor" fillOpacity=".55" stroke="none" />
      </g>
    </svg>
  )
}

/** Page-number medallion in the footer. */
export function FootMark({ children }: { children: React.ReactNode }) {
  return (
    <span className="m-num">
      <svg viewBox="0 0 120 44" fill="none" stroke="currentColor" aria-hidden>
        <path d="M22 22C32 6 42 4 60 4S88 6 98 22C88 38 78 40 60 40S32 38 22 22Z" fill="var(--m-tint)" strokeWidth="1.6" />
        <path d="M22 22H4M98 22H116" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M22 22l-5-4-5 4 5 4zM98 22l5-4 5 4-5 4z" fill="currentColor" fillOpacity=".5" strokeWidth="1" />
      </svg>
      <span>{children}</span>
    </span>
  )
}

/** Arch above the text of the two opening pages. */
export function Unwan({ className = '' }: { className?: string }) {
  return (
    <svg className={`m-unwan ${className}`} viewBox="0 0 400 90" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden>
      <path d="M0 88H60C110 88 118 58 150 46C176 36 188 24 200 4C212 24 224 36 250 46C282 58 290 88 340 88H400" strokeWidth="2" fill="var(--m-tint)" vectorEffect="non-scaling-stroke" />
      <path d="M30 88C96 82 116 66 150 55C178 46 190 36 200 20C210 36 222 46 250 55C284 66 304 82 370 88" strokeWidth="1" opacity=".7" vectorEffect="non-scaling-stroke" />
      <path d="M200 30C208 44 214 50 226 58C214 60 206 66 200 78C194 66 186 60 174 58C186 50 192 44 200 30Z" fill="currentColor" fillOpacity=".22" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
      <path d="M150 88C152 74 164 68 178 70M250 88C248 74 236 68 222 70M110 88C114 78 126 74 138 74M290 88C286 78 274 74 262 74" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
