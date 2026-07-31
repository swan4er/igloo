'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createNoise4D } from 'simplex-noise'
import { CanvasTexture, RepeatWrapping, type PlaneGeometry } from 'three'
import { CONFIG } from '@/lib/config'
import { hash01 } from '@/lib/hash'
import { terrainHeight } from '@/lib/terrain-height'

/**
 * Готовит бесшовную шумовую текстуру.
 * Координаты картинки заворачиваются в окружности и подаются
 * в четырёхмерный шум — благодаря этому противоположные края
 * текстуры совпадают, и при бесконечном сползании не видно швов.
 */
function createFogTexture(resolution: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = resolution
  canvas.height = resolution

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Двумерный контекст недоступен')

  let counter = 0
  const noise4D = createNoise4D(() => hash01(counter++))
  const image = context.createImageData(resolution, resolution)

  for (let y = 0; y < resolution; y++) {
    for (let x = 0; x < resolution; x++) {
      const u = (x / resolution) * Math.PI * 2
      const v = (y / resolution) * Math.PI * 2

      // Четыре октавы: крупные клочья плюс мелкая рвань
      let value = 0
      let amplitude = 1
      let scale = 1
      for (let octave = 0; octave < 4; octave++) {
        value +=
          noise4D(
            Math.cos(u) * scale,
            Math.sin(u) * scale,
            Math.cos(v) * scale,
            Math.sin(v) * scale
          ) * amplitude
        amplitude *= 0.5
        scale *= 2
      }

      // Порог приподнят, чтобы туман был клочковатым, а не сплошной пеленой
      const alpha = Math.max(0, Math.min(1, value * 0.6 + 0.35))
      const i = (y * resolution + x) * 4
      image.data[i] = 255
      image.data[i + 1] = 255
      image.data[i + 2] = 255
      image.data[i + 3] = alpha * 255
    }
  }

  context.putImageData(image, 0, 0)

  const texture = new CanvasTexture(canvas)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.repeat.set(3, 3)
  return texture
}

export function GroundFog() {
  const texture = useMemo(() => createFogTexture(CONFIG.groundFog.resolution), [])
  const offset = useRef(0)
  const geometryRef = useRef<PlaneGeometry>(null)

  useEffect(() => () => texture.dispose(), [texture])

  /*
   * Туман повторяет форму земли и висит над ней на заданной высоте.
   *
   * Раньше это была ровная плоскость, и она резала холмы: там, где
   * склон поднимался выше неё, по снегу шла отчётливая линия среза.
   * Теперь вершины тумана берут ту же высоту, что и земля под ними,
   * поэтому пелена обтекает любой рельеф.
   */
  useEffect(() => {
    const geometry = geometryRef.current
    if (!geometry) return

    const position = geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      // Знак перевёрнут по той же причине, что и у земли: локальная
      // ось Y повёрнутой плоскости смотрит против мировой глубины
      const z = -position.getY(i)
      position.setZ(i, terrainHeight(x, z) + CONFIG.groundFog.height)
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }, [])

  useFrame((_, delta) => {
    offset.current += CONFIG.groundFog.driftSpeed * delta
    texture.offset.set(offset.current, offset.current * 0.6)
  })

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      // Туман — это дымка, он не должен ловить курсор и отбрасывать тень
      raycast={() => null}
    >
      {/* Сетка нужна частая: по ней туман повторяет форму земли */}
      <planeGeometry
        ref={geometryRef}
        args={[
          CONFIG.groundFog.size,
          CONFIG.groundFog.size,
          CONFIG.groundFog.segments,
          CONFIG.groundFog.segments,
        ]}
      />
      <meshBasicMaterial
        map={texture}
        color={CONFIG.groundFog.color}
        transparent
        opacity={CONFIG.groundFog.opacity}
        depthWrite={false}
      />
    </mesh>
  )
}
