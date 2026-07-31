'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Noise,
  Vignette,
} from '@react-three/postprocessing'
import type {
  ChromaticAberrationEffect,
  DepthOfFieldEffect,
} from 'postprocessing'
import { Vector2, Vector3 } from 'three'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { useReducedMotion } from '@/lib/use-reduced-motion'
import { TransitionEffect } from './TransitionEffect'

/**
 * Постобработка сцены.
 *
 * Отдельная история — переход. Готовый эффект «глитча» здесь не
 * подходит: он рвёт кадр на прямоугольные блоки, и это читается как
 * потеря телевизионного сигнала. В оригинале переход другой: цветные
 * каналы разъезжаются к краям кадра, картинка смазывается к периферии,
 * а снизу поднимается сплошная заливка. Разъезд каналов делается здесь,
 * размытие и заливка живут в HUD.
 */
export function Effects() {
  const quality = useSceneStore((state) => state.quality)
  const reducedMotion = useReducedMotion()
  const aberrationRef = useRef<ChromaticAberrationEffect>(null)
  const dofRef = useRef<DepthOfFieldEffect>(null)

  const offset = useMemo(
    () => new Vector2(CONFIG.effects.aberration[0], CONFIG.effects.aberration[1]),
    []
  )

  /** Точка, на которой держится фокус: центр сферы */
  const focusTarget = useMemo(
    () => new Vector3(0, CONFIG.sphere.hoverHeight, 0),
    []
  )

  useFrame((state, delta) => {
    /*
     * Фокус ведём вручную, а не через привязку к объекту.
     *
     * Привязка ставит плоскость фокуса ровно на сферу, а размытие
     * симметрично: снег перед сферой размывается ровно так же, как
     * горы за ней. Поэтому плоскость отодвигается за сферу, и вся
     * зона от камеры до неё остаётся резкой.
     *
     * Оба значения считаются от текущего расстояния до сферы: камера
     * отъезжает втрое, и фиксированные метры промахнулись бы.
     */
    const dof = dofRef.current
    if (dof) {
      const distance = state.camera.position.distanceTo(focusTarget)
      // Значения живут в материале круга нерезкости и задаются в метрах
      dof.cocMaterial.focusDistance = distance * CONFIG.effects.dofFocusFactor
      dof.cocMaterial.focusRange = distance * CONFIG.effects.dofRangeFactor
    }

    const effect = aberrationRef.current
    if (!effect) return

    const progress = useSceneStore.getState().progress
    const { glitchStart, landingStart } = CONFIG.phases

    /*
     * Ближе к концу прокрутки аберрация нарастает. Умножитель растёт
     * по кубу: почти весь путь эффекта не видно, а на последних
     * процентах он врывается разом.
     */
    const t = Math.min(
      1,
      Math.max(0, (progress - glitchStart) / (landingStart - glitchStart))
    )
    const boost = reducedMotion ? 0 : t * t * t * CONFIG.effects.aberrationBoost

    // Плавно подтягиваем, чтобы на быстрой прокрутке не дёргалось
    const target = 1 + boost
    const current = effect.offset.x / CONFIG.effects.aberration[0]
    const next = current + (target - current) * Math.min(1, delta * 12)

    effect.offset.set(
      CONFIG.effects.aberration[0] * next,
      CONFIG.effects.aberration[1] * next
    )
  })

  const bloom = (
    <Bloom
      intensity={CONFIG.effects.bloomIntensity}
      luminanceThreshold={CONFIG.effects.bloomThreshold}
      luminanceSmoothing={CONFIG.effects.bloomSmoothing}
      mipmapBlur
      resolutionScale={
        quality === 'high' ? CONFIG.effects.bloomResolution : 0.35
      }
    />
  )

  const aberration = (
    <ChromaticAberration
      ref={aberrationRef}
      offset={offset}
      // Аберрация усиливается к краям кадра, а центр остаётся чистым:
      // именно так ведёт себя настоящий объектив
      radialModulation
      modulationOffset={CONFIG.effects.aberrationRadial}
    />
  )

  /*
   * Шейдер перехода висит в цепочке постоянно.
   *
   * Подключать его только на время перехода заманчиво: работает он лишь
   * в конце прокрутки. Но менять состав цепочки на ходу нельзя —
   * библиотека постобработки пересобирает её и падает на попытке
   * сериализовать объекты сцены, а вместе с ней ложится и вся картинка.
   *
   * Отключать его через режим пропуска тоже не выйдет: обратно шейдер
   * уже не собирается, и переход просто не наступает.
   *
   * Поэтому эффект остаётся на месте, а экономия достигается внутри
   * шейдера: пока размытия нет, он пропускает весь тяжёлый цикл.
   */
  const transition =
    reducedMotion || !CONFIG.debug.transition ? <></> : <TransitionEffect />

  if (quality === 'low') {
    return (
      <EffectComposer key="low">
        {CONFIG.debug.bloom ? bloom : <></>}
        {CONFIG.debug.aberration ? aberration : <></>}
        <Noise opacity={CONFIG.effects.noiseOpacity} />
        <Vignette darkness={CONFIG.effects.vignetteDarkness} offset={0.25} />
        {transition}
      </EffectComposer>
    )
  }

  return (
    <EffectComposer key={`high-${CONFIG.effects.dofEnabled}`}>
      {CONFIG.debug.bloom ? bloom : <></>}
      {/* Глубина резкости — самый дорогой эффект, в лёгком режиме его нет.
          Фокус держится на сфере: камера отъезжает, и фиксированное
          расстояние промахнулось бы */}
      {CONFIG.effects.dofEnabled ? (
        <DepthOfField
          ref={dofRef}
          bokehScale={CONFIG.effects.dofBokehScale}
        />
      ) : (
        <></>
      )}
      {CONFIG.debug.aberration ? aberration : <></>}
      {CONFIG.debug.grain ? (
        <Noise opacity={CONFIG.effects.noiseOpacity} />
      ) : (
        <></>
      )}
      <Vignette darkness={CONFIG.effects.vignetteDarkness} offset={0.25} />
      {/* Переход идёт последним: он ложится поверх готовой картинки */}
      {transition}
    </EffectComposer>
  )
}
