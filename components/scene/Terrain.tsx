'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  ClampToEdgeWrapping,
  Raycaster,
  Vector2,
  type PlaneGeometry,
} from 'three'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { SnowCanvas } from '@/lib/snow-canvas'
import { useMaterialTextures } from '@/lib/use-material-textures'
import { raycastTerrain, terrainHeight } from '@/lib/terrain-height'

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

    const position = geometry.attributes.position

    for (let i = 0; i < position.count; i++) {
      /*
       * Плоскость повёрнута на прямой угол, и её локальная ось Y
       * смотрит ПРОТИВ мировой глубины: вершина с локальным y = +5
       * оказывается в мире на z = -5. Знак нужно перевернуть, иначе
       * земля строится по зеркальной формуле.
       *
       * Именно на этом уезжал след от курсора: он ищет высоту по
       * мировым координатам, а земля была построена по локальным, и
       * снег приминался зеркально по глубине.
       */
      position.setZ(i, terrainHeight(position.getX(i), -position.getY(i)))
    }

    position.needsUpdate = true
    geometry.computeVertexNormals()
  }, [segments])

  const raycaster = useMemo(() => new Raycaster(), [])
  const hit = useMemo(() => ({ x: 0, y: 0, z: 0 }), [])
  const pointerVector = useMemo(() => new Vector2(), [])

  const frameCounter = useRef(0)

  useFrame(() => {
    if (!CONFIG.debug.snowTrail) return

    // Карта следов обновляется не каждый кадр: отправка её в
    // видеопамять стоит около миллисекунды, а разницы на глаз нет
    frameCounter.current += 1
    if (frameCounter.current % CONFIG.terrain.snowUpdateEvery !== 0) return

    snow.fade()

    /*
     * Курсор ищет точку на самом снегу, а не на условной плоскости под
     * ним. Пока луч пересекался с плоскостью нулевого уровня, отпечаток
     * уезжал вверх по склону: у подножия дюны луч уходил под неё и
     * встречал плоскость уже за вершиной.
     */
    pointerVector.set(pointer.x, pointer.y)
    raycaster.setFromCamera(pointerVector, camera)

    const { origin, direction } = raycaster.ray
    const found = raycastTerrain(
      origin.x,
      origin.y,
      origin.z,
      direction.x,
      direction.y,
      direction.z,
      hit
    )

    if (found) snow.stamp(hit.x, hit.z, CONFIG.terrain.brushRadius)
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
