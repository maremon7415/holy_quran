import type { ReactNode } from 'react'

/** The mihrab arch that marks the guide: chapters on the hub, the icon of a guide, the name of a prophet. */
export function Arch({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`relative isolate grid place-items-center overflow-hidden ${className}`}>
      <svg aria-hidden viewBox="0 0 100 124" preserveAspectRatio="none" className="absolute inset-0 -z-10 size-full">
        <path d="M2 122V56C2 30 24 22 50 2c26 20 48 28 48 54v66Z" fill="var(--accent)" stroke="var(--gold)" strokeOpacity=".55" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <path d="M9 122V59C9 37 28 29 50 12c22 17 41 25 41 47v63" fill="none" stroke="var(--gold)" strokeOpacity=".28" vectorEffect="non-scaling-stroke" />
      </svg>
      {children}
    </span>
  )
}
