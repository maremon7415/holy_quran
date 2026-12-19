import { useEffect, useState } from 'react'

/** true after the first frame, so heavy content mounts after the navigation transition (loader shows after 120 ms only). */
export function useMounted() {
  const [m, setM] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setM(true))
    return () => cancelAnimationFrame(id)
  }, [])
  return m
}
