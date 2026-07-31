'use client'

import { useEffect, useRef } from 'react'
import { Html, useProgress } from '@react-three/drei'

/**
 * Прелоадер с процентами.
 *
 * Проценты обновляются через ref в кадре анимации, а не подпиской на
 * состояние. Подписка здесь запрещена: прелоадер показывается как
 * заглушка на время загрузки сцены, и обновление его состояния попадает
 * ровно в тот момент, когда React рендерит саму сцену. React на это
 * ругается «нельзя обновлять один компонент во время рендера другого».
 */
export function Loader() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      const { progress } = useProgress.getState()
      if (ref.current) ref.current.textContent = `${Math.round(progress)}%`
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <Html center>
      <div
        ref={ref}
        className="whitespace-nowrap text-xs tracking-widest text-slate-300"
      >
        0%
      </div>
    </Html>
  )
}
