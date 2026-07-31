'use client'

import { useEffect, useRef } from 'react'

/**
 * Живой пример того самого приёма: под курсором рисуется пятно, всё
 * полотно каждый кадр чуть темнеет. В сцене эта картинка отдаётся
 * материалу земли как карта рельефа, здесь она показана как есть.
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

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(rect.width * ratio)
      canvas.height = Math.floor(rect.height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.fillStyle = '#0b0e12'
      context.fillRect(0, 0, rect.width, rect.height)
    }

    resize()
    window.addEventListener('resize', resize)

    let frame = requestAnimationFrame(function tick() {
      const rect = canvas.getBoundingClientRect()

      // Полотно медленно темнеет: так следы затягиваются сами собой
      context.globalCompositeOperation = 'source-over'
      context.fillStyle = 'rgba(11,14,18,0.035)'
      context.fillRect(0, 0, rect.width, rect.height)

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
        gradient.addColorStop(0, 'rgba(207,228,255,0.42)')
        gradient.addColorStop(1, 'rgba(207,228,255,0)')
        context.fillStyle = gradient
        context.beginPath()
        context.arc(point.x, point.y, radius, 0, Math.PI * 2)
        context.fill()
      }

      frame = requestAnimationFrame(tick)
    })

    return () => {
      cancelAnimationFrame(frame)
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
        className="h-[240px] w-full touch-none rounded-sm border border-slate-100/10 sm:h-[320px]"
        aria-label="Полотно, на котором курсор оставляет затухающий след"
        role="img"
      />
      <p className="pointer-events-none absolute bottom-4 left-4 text-[11px] uppercase tracking-[0.25em] text-slate-500">
        проведите курсором
      </p>
    </div>
  )
}

export function HowSnow() {
  return (
    <section className="border-t border-slate-100/10">
      <div className="mx-auto max-w-6xl px-6 py-28 sm:py-40">
        <p className="text-[11px] uppercase tracking-[0.35em] text-slate-500">
          02 / снег
        </p>
        <h2 className="mt-8 max-w-[20ch] text-3xl leading-[1.15] tracking-tight text-slate-100 sm:text-5xl">
          Снег помнит курсор
        </h2>

        <div className="mt-14">
          <SnowTrail />
        </div>

        <div className="mt-14 grid gap-x-16 gap-y-8 sm:grid-cols-2">
          <p className="max-w-[46ch] text-sm leading-[1.75] tracking-[0.01em] text-slate-400">
            Это обычный двумерный холст, тот же, на котором в браузере рисуют
            графики. Под курсором на нём появляется светлое пятно, а всё
            полотно каждый кадр чуть темнеет: поэтому следы затягиваются сами.
          </p>
          <div className="max-w-[46ch]">
            <p className="text-sm leading-[1.75] tracking-[0.01em] text-slate-400">
              В сцене эта картинка отдаётся материалу земли как карта рельефа:
              где светлее, там вершины проседают вниз. Никакого волшебства,
              просто картинка, которую читают как высоту.
            </p>
            <p className="mt-6 text-sm leading-[1.75] tracking-[0.01em] text-[oklch(78%_0.09_245)]">
              Самый эффектный элемент сцены сделан инструментом, который знает
              любой фронтендер.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
