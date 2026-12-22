import type { KeyboardEvent } from 'react'

/**
 * Keyboard support for a row of tabs or radio buttons (WAI-ARIA "roving tabindex"): Tab reaches the group once, the arrow keys, Home and End
 * move inside it. Put `onKeyDown={onRovingKeys}` on the role="tablist" / "radiogroup" element and `tabIndex={rovingTab(selected)}` on each item.
 * Moving also selects, as a native radio group does; add `data-manual` to the group when selecting has a heavy effect (a page change) and should
 * wait for Enter or Space.
 */
export function onRovingKeys(e: KeyboardEvent<HTMLElement>) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"], [role="radio"]')).filter((x) => !x.hasAttribute('disabled'))
  const at = items.indexOf((e.target as HTMLElement).closest<HTMLElement>('[role="tab"], [role="radio"]')!)
  if (at < 0) return
  const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
  const to = nextIndex(e.key, at, items.length, rtl)
  if (to === null) return
  e.preventDefault()
  if (to === at) return
  items[to].focus()
  if (!e.currentTarget.hasAttribute('data-manual')) items[to].click()
}

/** Index that a key moves to (wrapping at the ends), or null when the key is not ours. */
export function nextIndex(key: string, at: number, n: number, rtl = false): number | null {
  switch (key) {
    case 'ArrowRight': return (at + (rtl ? n - 1 : 1)) % n
    case 'ArrowLeft': return (at + (rtl ? 1 : n - 1)) % n
    case 'ArrowDown': return (at + 1) % n
    case 'ArrowUp': return (at + n - 1) % n
    case 'Home': return 0
    case 'End': return n - 1
    default: return null
  }
}

/** Only the selected item is a Tab stop. With nothing selected yet (`none`), the first item (`index` 0) is. */
export const rovingTab = (selected: boolean, index = -1, none = false) => (selected || (none && index === 0) ? 0 : -1)
