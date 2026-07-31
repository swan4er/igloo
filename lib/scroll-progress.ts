'use client'

import { useEffect, type RefObject } from 'react'
import { useSceneStore } from './store'

/**
 * Прогресс прокрутки внутри секции: 0 — секция только коснулась верха окна,
 * 1 — секция полностью прокручена.
 * Вынесено в чистую функцию, чтобы логику можно было проверить тестами
 * без браузера.
 */
export function computeProgress(
  sectionTop: number,
  sectionHeight: number,
  scrollY: number,
  viewportHeight: number
): number {
  const scrollable = sectionHeight - viewportHeight
  if (scrollable <= 0) return 0
  const raw = (scrollY - sectionTop) / scrollable
  return Math.min(1, Math.max(0, raw))
}

/**
 * Следит за прокруткой и пишет прогресс в хранилище.
 * Значение обновляется в кадре анимации, а не напрямую в обработчике —
 * так браузер не пересчитывает раскладку на каждое событие прокрутки.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>): void {
  const setProgress = useSceneStore((state) => state.setProgress)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const element = ref.current
      if (!element) return
      const top = element.offsetTop
      const height = element.offsetHeight
      setProgress(
        computeProgress(top, height, window.scrollY, window.innerHeight)
      )
    }

    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ref, setProgress])
}
