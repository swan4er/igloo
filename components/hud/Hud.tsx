'use client'

import { useEffect, useRef } from 'react'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'

/**
 * Надписи по углам и слой затемнения.
 * Прозрачность слоя обновляется напрямую через ref, а не через состояние
 * React: прогресс меняется каждый кадр, и перерисовка дерева на каждое
 * значение уронила бы частоту кадров.
 */
export function Hud() {
  const overlayRef = useRef<HTMLDivElement>(null)
  const cornersRef = useRef<HTMLDivElement>(null)
  const quality = useSceneStore((state) => state.quality)
  const setQuality = useSceneStore((state) => state.setQuality)

  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      const progress = useSceneStore.getState().progress
      const { glitchStart, landingStart } = CONFIG.phases
      const fade = Math.min(
        1,
        Math.max(0, (progress - glitchStart) / (landingStart - glitchStart))
      )
      if (overlayRef.current) overlayRef.current.style.opacity = String(fade)
      if (cornersRef.current) {
        cornersRef.current.style.opacity = String(
          Math.max(0, 1 - progress * 2.2)
        )
      }
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <>
      <div
        ref={cornersRef}
        className="pointer-events-none absolute inset-0 p-6 text-[11px] uppercase leading-relaxed tracking-[0.2em] text-slate-100/90 sm:p-10"
      >
        <div className="absolute left-6 top-6 sm:left-10 sm:top-10">
          <div className="text-2xl font-medium tracking-[0.3em]">
            {CONFIG.brand}
          </div>
          <div className="mt-3 normal-case tracking-widest text-slate-100/60">
            // Copyright © 2026
            <br />
            Все права защищены.
          </div>
        </div>

        <div className="absolute right-6 top-6 max-w-[15rem] text-right sm:right-10 sm:top-10">
          <div className="text-slate-100/60">////// Манифест</div>
          <div className="mt-3 normal-case tracking-widest">
            Мы строим тишину, в которой слышно, как растёт лёд.
          </div>
        </div>

        <div className="absolute bottom-6 left-6 normal-case tracking-widest sm:bottom-10 sm:left-10">
          Крутите вниз.
          <br />
          Наведите курсор на снег.
        </div>
      </div>

      {/* Ручной тумблер качества: на записи иногда нужно переключить
          режим самому, не дожидаясь счётчика кадров */}
      <button
        type="button"
        onClick={() => setQuality(quality === 'high' ? 'low' : 'high')}
        className="absolute bottom-6 right-6 rounded border border-slate-100/20 px-3 py-2 text-[10px] uppercase tracking-[0.2em] text-slate-100/70 transition hover:border-slate-100/50 hover:text-slate-100 sm:bottom-10 sm:right-10"
      >
        Качество: {quality === 'high' ? 'высокое' : 'низкое'}
      </button>

      <div
        ref={overlayRef}
        className="pointer-events-none absolute inset-0 opacity-0"
        style={{ backgroundColor: CONFIG.glitchColor }}
      />
    </>
  )
}
