'use client'

import { useEffect, useState } from 'react'

/**
 * Пользователь мог попросить систему уменьшить анимации.
 * Для части людей резкие эффекты вроде глитча вызывают дурноту,
 * поэтому такие эффекты мы обязаны отключать.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return reduced
}
