'use client'

import { useEffect, useRef } from 'react'

/*
 * Цвета полотна.
 *
 * Свежий снег чуть светлее фона страницы: иначе поле сливается с ней и
 * читается не как поверхность, а как дыра в вёрстке. След — холодный
 * тёмный тон той же синевы, что и весь текст.
 */
const SNOW = '#f2f4f7'
const FADE = 'rgba(242,244,247,0.028)'

/**
 * Живой пример того самого приёма: под курсором остаётся след, всё
 * полотно каждый кадр чуть выцветает. В сцене эта картинка отдаётся
 * материалу земли как карта высоты, здесь она показана как есть.
 *
 * Цвета здесь обратные тем, что в сцене: страница светлая, и след
 * читается тёмным, а не светлым. Движку это безразлично — он смотрит
 * на разницу яркости, а не на её направление.
 *
 * Секция не рассказывает про приём, а даёт его потрогать. Код внутри
 * ровно тот же, что и в сцене, только без трёхмерной части.
 */
function SnowTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointer = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    /*
     * Размеры холста запоминаются, а не спрашиваются каждый кадр.
     *
     * Запрос геометрии элемента заставляет браузер пересчитать всю
     * вёрстку страницы прямо сейчас. Раз в кадр, на странице с
     * прилипшей сценой, это стоило сотен миллисекунд в момент
     * прокрутки к лендингу.
     */
    let width = 0
    let height = 0

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.fillStyle = SNOW
      context.fillRect(0, 0, width, height)
    }

    resize()
    window.addEventListener('resize', resize)

    /*
     * Пока секция за пределами экрана, полотно не рисуется вовсе.
     *
     * Иначе оно крутится с первой секунды загрузки и отбирает кадры у
     * трёхмерной сцены, которая в этот момент занимает весь экран.
     */
    let visible = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) resize()
      },
      { rootMargin: '100px' }
    )
    observer.observe(canvas)

    let frame = requestAnimationFrame(function tick() {
      if (!visible) {
        frame = requestAnimationFrame(tick)
        return
      }

      // Полотно медленно выцветает: так следы затягиваются сами собой
      context.globalCompositeOperation = 'source-over'
      context.fillStyle = FADE
      context.fillRect(0, 0, width, height)

      const point = pointer.current
      if (point) {
        const radius = 42
        const gradient = context.createRadialGradient(
          point.x,
          point.y,
          0,
          point.x,
          point.y,
          radius
        )
        gradient.addColorStop(0, 'rgba(53,69,94,0.22)')
        gradient.addColorStop(1, 'rgba(53,69,94,0)')
        context.fillStyle = gradient
        context.beginPath()
        context.arc(point.x, point.y, radius, 0, Math.PI * 2)
        context.fill()
      }

      frame = requestAnimationFrame(tick)
    })

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  const track = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    pointer.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        onPointerMove={track}
        onPointerLeave={() => {
          pointer.current = null
        }}
        className="h-[240px] w-full touch-none rounded-sm border border-rule sm:h-[320px]"
        aria-label="Полотно, на котором курсор оставляет затухающий след"
        role="img"
      />
      <p className="pointer-events-none absolute bottom-4 left-4 text-[11px] uppercase tracking-[0.25em] text-muted">
        проведите курсором
      </p>
    </div>
  )
}

export function HowSnow() {
  return (
    <section className="border-t border-rule">
      <div className="mx-auto max-w-6xl px-6 py-28 sm:py-40">
        <p className="text-[11px] uppercase tracking-[0.35em] text-muted">
          02 / снег
        </p>
        <h2 className="mt-8 max-w-[20ch] text-3xl leading-[1.15] tracking-tight text-ink sm:text-5xl">
          Снег помнит курсор
        </h2>

        <div className="mt-14">
          <SnowTrail />
        </div>

        <div className="mt-14 grid gap-x-16 gap-y-8 sm:grid-cols-2">
          <p className="max-w-[46ch] text-sm leading-[1.75] tracking-[0.01em] text-body">
            Это обычный двумерный холст, тот же, на котором в браузере рисуют
            графики. Под курсором на нём остаётся пятно, а всё полотно каждый
            кадр чуть выцветает: поэтому следы затягиваются сами.
          </p>
          <div className="max-w-[46ch]">
            <p className="text-sm leading-[1.75] tracking-[0.01em] text-body">
              В сцене эта картинка отдаётся материалу земли как карта высоты:
              где остался след, там вершины проседают вниз. Никакого
              волшебства, просто картинка, которую читают как рельеф.
            </p>
            <p className="mt-6 text-sm leading-[1.75] tracking-[0.01em] text-accent">
              Самый эффектный элемент сцены сделан инструментом, который знает
              любой фронтендер.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
