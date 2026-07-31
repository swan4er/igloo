'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CatmullRomCurve3, Vector3 } from 'three'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { useReducedMotion } from '@/lib/use-reduced-motion'

export function CameraRig() {
  const reducedMotion = useReducedMotion()
  const lookAt = useRef(new Vector3())
  const position = useRef(new Vector3())

  const pathCurve = useMemo(
    () =>
      new CatmullRomCurve3(
        CONFIG.camera.positions.map((p) => new Vector3(...p)),
        false,
        'catmullrom',
        0.5
      ),
    []
  )

  const targetCurve = useMemo(
    () =>
      new CatmullRomCurve3(
        CONFIG.camera.targets.map((p) => new Vector3(...p)),
        false,
        'catmullrom',
        0.5
      ),
    []
  )

  useFrame((state) => {
    const progress = useSceneStore.getState().progress
    const time = state.clock.elapsedTime

    pathCurve.getPointAt(Math.min(0.999999, progress), position.current)
    targetCurve.getPointAt(Math.min(0.999999, progress), lookAt.current)

    // Микро-дрожание, чтобы кадр не выглядел мёртвым.
    // При системной настройке «меньше движения» его быть не должно
    const shake = reducedMotion ? 0 : CONFIG.camera.shake
    position.current.x += Math.sin(time * 0.7) * shake
    position.current.y += Math.sin(time * 0.9 + 1.3) * shake

    // Слабый параллакс: камера ведётся за мышью
    position.current.x += state.pointer.x * CONFIG.camera.parallax
    position.current.y += state.pointer.y * CONFIG.camera.parallax * 0.5

    state.camera.position.copy(position.current)
    state.camera.lookAt(lookAt.current)
  })

  return null
}
