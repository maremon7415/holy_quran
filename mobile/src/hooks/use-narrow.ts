import { useWindowDimensions } from 'react-native'

/**
 * True when the text has little room: a small phone, large text, or both (320 pt at 1.3x, 390 pt at 1.6x). Rows that put
 * a name next to a time or an Arabic title stack or drop the decorative part then, instead of cutting the text off.
 */
export function useNarrow(limit = 280) {
  const { width, fontScale } = useWindowDimensions()
  return width / fontScale < limit
}
