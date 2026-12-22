'use client'
import NextLink from 'next/link'
import { useState, type ComponentProps } from 'react'

/**
 * next/link that prefetches when the reader points at the link instead of when the link scrolls into view.
 *
 * These pages are static, so a viewport prefetch downloads the whole target: scrolling once through /quran fetched 4.3 MB of surahs nobody
 * had asked for, and on a slow line those requests also delayed the page that was finally tapped. Pass `prefetch` to choose differently
 * (`null` = in the viewport, as next/link does by default). A tap goes straight to the navigation request: starting a prefetch at touch time only
 * puts more round trips in front of it.
 */
export default function AppLink({ prefetch, onPointerEnter, onFocus, ...rest }: ComponentProps<typeof NextLink>) {
  const [wanted, setWanted] = useState(false)
  if (prefetch !== undefined) return <NextLink prefetch={prefetch} onPointerEnter={onPointerEnter} onFocus={onFocus} {...rest} />
  return (
    <NextLink
      prefetch={wanted ? null : false}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setWanted(true); onPointerEnter?.(e) }}
      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setWanted(true); onFocus?.(e) }}
      {...rest}
    />
  )
}
