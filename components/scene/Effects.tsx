'use client'

import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Glitch,
  Noise,
  Vignette,
} from '@react-three/postprocessing'
import { GlitchMode } from 'postprocessing'
import { useMemo } from 'react'
import { Vector2 } from 'three'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { useReducedMotion } from '@/lib/use-reduced-motion'

/**
 * EffectComposer плохо переносит условных детей: он собирает цепочку
 * эффектов один раз и не ожидает получить на месте эффекта false или
 * пустой фрагмент. Поэтому вместо условия внутри composer'а мы
 * собираем два разных composer'а и переключаем их целиком через key —
 * так цепочка эффектов всегда пересобирается честно.
 */
export function Effects() {
  const phase = useSceneStore((state) => state.phase)
  const quality = useSceneStore((state) => state.quality)
  const reducedMotion = useReducedMotion()
  const glitching = phase === 'glitch' && !reducedMotion

  // Эффекты принимают пары чисел только как Vector2, обычный массив
  // им не подходит
  const vectors = useMemo(
    () => ({
      aberration: new Vector2(0.0015, 0.0012),
      glitchDelay: new Vector2(0, 0),
      glitchDuration: new Vector2(0.15, 0.35),
      glitchStrength: new Vector2(0.35, 0.8),
      glitchAberration: new Vector2(0.004, 0.012),
    }),
    []
  )

  const glitch = (
    <Glitch
      active={glitching}
      mode={glitching ? GlitchMode.CONSTANT_WILD : GlitchMode.DISABLED}
      delay={vectors.glitchDelay}
      duration={vectors.glitchDuration}
      strength={vectors.glitchStrength}
      chromaticAberrationOffset={vectors.glitchAberration}
    />
  )

  const bloom = (
    <Bloom
      intensity={CONFIG.effects.bloomIntensity}
      luminanceThreshold={CONFIG.effects.bloomThreshold}
      luminanceSmoothing={CONFIG.effects.bloomSmoothing}
      mipmapBlur
      resolutionScale={quality === 'high' ? 1 : 0.5}
    />
  )

  if (quality === 'low') {
    return (
      <EffectComposer key="low">
        {bloom}
        <ChromaticAberration offset={vectors.aberration} />
        <Noise opacity={CONFIG.effects.noiseOpacity} />
        <Vignette darkness={CONFIG.effects.vignetteDarkness} offset={0.25} />
        {glitch}
      </EffectComposer>
    )
  }

  return (
    <EffectComposer key="high">
      {bloom}
      {/* Глубина резкости — самый дорогой эффект, в лёгком режиме его нет */}
      <DepthOfField
        focusDistance={CONFIG.effects.dofFocusDistance}
        focalLength={CONFIG.effects.dofFocalLength}
        bokehScale={CONFIG.effects.dofBokehScale}
      />
      <ChromaticAberration offset={vectors.aberration} />
      <Noise opacity={CONFIG.effects.noiseOpacity} />
      <Vignette darkness={CONFIG.effects.vignetteDarkness} offset={0.25} />
      {glitch}
    </EffectComposer>
  )
}
