'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Points as PointsType } from 'three'
import { CONFIG } from '@/lib/config'
import { hash01 } from '@/lib/hash'
import { useSceneStore } from '@/lib/store'

export function Snowfall() {
  const pointsRef = useRef<PointsType>(null)
  const quality = useSceneStore((state) => state.quality)
  const count =
    quality === 'high' ? CONFIG.snowfall.count : CONFIG.low.snowfallCount

  /*
   * Стартовые позиции раскладываются хеш-функцией, а не Math.random:
   * картинка выглядит так же беспорядочно, но воспроизводится один в
   * один при каждой загрузке. Полезно при пересъёмке дубля — кадр будет
   * ровно таким же.
   */
  const positions = useMemo(() => {
    const array = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      array[i * 3] = (hash01(i, 1) - 0.5) * CONFIG.snowfall.area
      array[i * 3 + 1] = hash01(i, 2) * CONFIG.snowfall.height
      array[i * 3 + 2] = (hash01(i, 3) - 0.5) * CONFIG.snowfall.area
    }
    return array
  }, [count])

  useFrame((state, delta) => {
    const points = pointsRef.current
    if (!points) return

    const attribute = points.geometry.attributes.position
    const array = attribute.array as Float32Array
    const time = state.clock.elapsedTime

    for (let i = 0; i < count; i++) {
      // Каждая снежинка падает со своей скоростью, иначе снегопад
      // выглядит как опускающаяся сетка
      const speed = 0.5 + hash01(i, 4)
      array[i * 3 + 1] -= CONFIG.snowfall.fallSpeed * speed * delta
      array[i * 3] += Math.sin(time * 0.3 + i) * CONFIG.snowfall.driftSpeed * delta

      if (array[i * 3 + 1] < 0) {
        array[i * 3 + 1] = CONFIG.snowfall.height
        array[i * 3] = (hash01(i, 1) - 0.5) * CONFIG.snowfall.area
      }
    }

    attribute.needsUpdate = true
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        {/* Количество и размер элемента берутся из args — дублировать
            их отдельными пропами нельзя, они конфликтуют между версиями */}
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={CONFIG.snowfall.size}
        sizeAttenuation
        transparent
        opacity={0.75}
        depthWrite={false}
      />
    </points>
  )
}
