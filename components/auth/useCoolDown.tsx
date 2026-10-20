'use client'

import { useEffect, useState } from 'react'

/** Counts down once per second. Call the setter with seconds to start. */
export function useCooldown() {
  const [left, setLeft] = useState(0)

  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [left])

  return [left, setLeft] as const
}
