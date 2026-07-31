'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { createNoise2D } from 'simplex-noise'
import {
  ClampToEdgeWrapping,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  type PlaneGeometry,
} from 'three'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { SnowCanvas } from '@/lib/snow-canvas'
import { useMaterialTextures } from '@/lib/use-material-textures'

/** Детерминированный генератор для шума: не Math.random */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function Terrain() {
  const geometryRef = useRef<PlaneGeometry>(null)
  const quality = useSceneStore((state) => state.quality)
  const { camera, pointer } = useThree()

  const segments =
    quality === 'high'
      ? CONFIG.quality.terrainSegments
      : CONFIG.low.terrainSegments
  const resolution =
    quality === 'high' ? CONFIG.terrain.snowResolution : CONFIG.low.snowResolution

  const snow = useMemo(
    () => new SnowCanvas(resolution, CONFIG.terrain.areaSize),
    [resolution]
  )

  /*
   * Карта следов покрывает не всю землю, а только площадку в центре.
   * Плоскость одна и большая, поэтому карту нужно сжать к середине:
   * повтор задаёт масштаб, сдвиг ставит её по центру, а режим
   * «не повторять» не даёт следам размножиться по всей равнине.
   */
  useEffect(() => {
    const scale = CONFIG.terrain.planeSize / CONFIG.terrain.areaSize
    const offset = (1 - 1 / scale) / 2
    for (const texture of [snow.texture, snow.aoTexture]) {
      texture.wrapS = ClampToEdgeWrapping
      texture.wrapT = ClampToEdgeWrapping
      texture.repeat.set(scale, scale)
      texture.offset.set(-offset * scale, -offset * scale)
      texture.needsUpdate = true
    }
  }, [snow])

  const textures = useMaterialTextures(
    CONFIG.textures.ground,
    CONFIG.textures.groundRepeat
  )
  const normalScale = useMemo(
    () => new Vector2(...CONFIG.textures.normalScale),
    []
  )

  useEffect(() => () => snow.dispose(), [snow])

  // Пологие холмы. Считаются один раз при монтировании.
  useEffect(() => {
    const geometry = geometryRef.current
    if (!geometry) return

    // aoMap читает второй набор координат текстуры, которого у обычной
    // плоскости нет. Копируем в него основной — иначе затенение следов
    // просто не появится, и молча, без ошибки
    if (!geometry.attributes.uv1) {
      geometry.setAttribute('uv1', geometry.attributes.uv)
    }

    const noise2D = createNoise2D(seededRandom(1337))
    const position = geometry.attributes.position

    const halfSize = CONFIG.terrain.planeSize / 2

    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const y = position.getY(i)

      /*
       * Одно непрерывное поле: слои шума считаются одинаково везде.
       * Крупные волны задают форму местности, мелкие дают рябь наста.
       */
      let height = 0
      for (const layer of CONFIG.relief.layers) {
        height += noise2D(x * layer.scale, y * layer.scale) * layer.height
      }

      /*
       * Единственное, что меняется по площади, — амплитуда. В середине
       * снег почти ровный, чтобы сфера стояла не на склоне, а к краю
       * холмы плавно вырастают. Кривая гладкая, без порогов: любое
       * «если дальше такого-то расстояния» оставляет на земле шов.
       */
      const distance = Math.min(1, Math.hypot(x, y) / halfSize)
      const eased = distance * distance * (3 - 2 * distance)
      const amplitude =
        CONFIG.relief.centerFlatness +
        eased * eased * CONFIG.relief.edgeGain

      position.setZ(i, height * amplitude)
    }

    position.needsUpdate = true
    geometry.computeVertexNormals()
  }, [segments])

  const raycaster = useMemo(() => new Raycaster(), [])
  const groundPlane = useMemo(() => new Plane(new Vector3(0, 1, 0), 0), [])
  const hit = useMemo(() => new Vector3(), [])
  const pointerVector = useMemo(() => new Vector2(), [])

  useFrame(() => {
    snow.fade()
    // Проецируем курсор на плоскость земли и оставляем там отпечаток
    pointerVector.set(pointer.x, pointer.y)
    raycaster.setFromCamera(pointerVector, camera)
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      snow.stamp(hit.x, hit.z, CONFIG.terrain.brushRadius)
    }
  })

  return (
    <>
      {/* Вся земля — одна плоскость: стыку неоткуда взяться */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry
          ref={geometryRef}
          args={[
            CONFIG.terrain.planeSize,
            CONFIG.terrain.planeSize,
            segments,
            segments,
          ]}
        />
        <meshStandardMaterial
          map={textures.map}
          normalMap={textures.normalMap}
          normalScale={normalScale}
          roughnessMap={textures.roughnessMap}
          color={CONFIG.terrain.color}
          metalness={0}
          // Карта следов физически опускает вершины: масштаб отрицательный,
          // потому что светлое пятно должно означать вмятину, а не бугор
          displacementMap={snow.texture}
          displacementScale={-CONFIG.terrain.snowDepth}
          // Затенение внутри следа. Вместе с тенью от солнца именно оно
          // делает борозду видимой: подмешать след в normalMap нельзя —
          // в шейдере three.js normalMap и bumpMap взаимоисключающие,
          // а normalMap уже занят фактурой снега
          aoMap={snow.aoTexture}
          aoMapIntensity={CONFIG.terrain.snowShadeIntensity}
        />
      </mesh>

    </>
  )
}
