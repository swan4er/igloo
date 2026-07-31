'use client'

import { useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { easing } from 'maath'
import { Color, Vector2, Vector3, type Group, type Mesh } from 'three'
import { buildSphereBlocks } from '@/lib/sphere-geometry'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { useMaterialTextures } from '@/lib/use-material-textures'

export function Sphere() {
  const groupRef = useRef<Group>(null)
  const blockRefs = useRef<(Mesh | null)[]>([])
  const quality = useSceneStore((state) => state.quality)
  const textures = useMaterialTextures(
    CONFIG.textures.block,
    CONFIG.textures.blockRepeat
  )
  const normalScale = useMemo(
    () => new Vector2(...CONFIG.textures.normalScale),
    []
  )

  /*
   * Цвет ядра выводится за пределы обычного белого. Так и должно быть:
   * значение яркости выше единицы попадает в порог свечения,
   * а обычный белый оно почти не замечает.
   */
  const coreColor = useMemo(
    () =>
      new Color(CONFIG.coreLight.color).multiplyScalar(
        CONFIG.coreLight.coreBrightness
      ),
    []
  )

  const blocks = useMemo(
    () =>
      buildSphereBlocks({
        rings: quality === 'high' ? CONFIG.sphere.rings : CONFIG.low.rings,
      }),
    [quality]
  )

  /** Точка под курсором в системе координат вращающейся кладки */
  const hitLocal = useRef(new Vector3())
  const hovering = useRef(false)

  // Заранее посчитанные направления «наружу» и исходные позиции блоков
  const basePositions = useMemo(
    () => blocks.map((block) => new Vector3(...block.position)),
    [blocks]
  )
  const directions = useMemo(
    () => basePositions.map((position) => position.clone().normalize()),
    [basePositions]
  )

  const onPointerMove = (event: ThreeEvent<PointerEvent>) => {
    hovering.current = true
    /*
     * Точка попадания переводится в систему координат вращающейся
     * группы. Без этого след от курсора уезжал бы вместе с вращением
     * сферы, хотя мышь стоит на месте.
     */
    if (groupRef.current) {
      hitLocal.current.copy(groupRef.current.worldToLocal(event.point.clone()))
    }
  }

  const target = useMemo(() => new Vector3(), [])

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += CONFIG.sphere.spin * delta
    }

    const radiusSquared = CONFIG.hover.radius * CONFIG.hover.radius
    const time = state.clock.elapsedTime

    for (let i = 0; i < blocks.length; i++) {
      const mesh = blockRefs.current[i]
      if (!mesh) continue

      const block = blocks[i]

      /*
       * Дыхание в покое. Фаза волны берётся из номеров кольца и кирпича,
       * поэтому соседи качаются вразнобой и кладка выглядит живой,
       * а не пульсирует целиком как один объект. Значение приведено
       * к диапазону от нуля до единицы: кирпич только поднимается
       * над своим местом, но никогда не проваливается внутрь сферы.
       */
      const phase = (block.ring + block.index) * CONFIG.pulse.spread
      const wave = 0.5 + 0.5 * Math.sin(time * CONFIG.pulse.speed + phase)

      /*
       * Влияние курсора затухает по расстоянию колоколом: у самой
       * точки максимум, дальше быстро сходит на нет. Резкая граница
       * выглядела бы как «ножницы» по кладке.
       */
      let influence = 0
      if (hovering.current) {
        const distanceSquared = basePositions[i].distanceToSquared(
          hitLocal.current
        )
        influence = Math.exp(-distanceSquared / radiusSquared)
      }

      /*
       * Волна и курсор складываются: у каждого своя сила. При равных
       * значениях под курсором кирпич уходит вдвое дальше, чем на
       * гребне спокойной волны.
       */
      const lift = CONFIG.pulse.lift * wave + CONFIG.hover.push * influence

      target.copy(basePositions[i]).addScaledVector(directions[i], lift)

      easing.damp3(mesh.position, target, CONFIG.hover.damping, delta)
    }
  })

  return (
    <group
      position={[0, CONFIG.sphere.hoverHeight, 0]}
      rotation={[0, 0, CONFIG.sphere.tilt]}
    >
      {/* Источник света внутри — именно он подсвечивает щели и окна */}
      <pointLight
        color={CONFIG.coreLight.color}
        intensity={CONFIG.coreLight.intensity}
        distance={CONFIG.coreLight.distance}
      />

      {/* Рассеянный свет достаёт до боковых граней кирпичей: точечный
          из центра идёт вдоль них и осветить их не может */}
      <ambientLight
        color={CONFIG.coreLight.color}
        intensity={CONFIG.coreLight.ambient}
      />

      {/* Светящееся ядро: даёт пересвеченное пятно в окнах */}
      {CONFIG.coreLight.showCore && (
        <mesh>
          <sphereGeometry args={[CONFIG.coreLight.coreRadius, 24, 24]} />
          <meshBasicMaterial color={coreColor} toneMapped={false} />
        </mesh>
      )}

      {/*
        Невидимая сфера-ловушка: курсор проверяется на пересечение только
        с ней, а не с сотней кирпичей. Это и дешевле, и даёт гладкую
        точку даже когда курсор попадает в щель между блоками.
      */}
      <mesh
        visible={false}
        onPointerMove={onPointerMove}
        onPointerOut={() => {
          hovering.current = false
        }}
      >
        <sphereGeometry
          args={[CONFIG.sphere.radius + CONFIG.sphere.thickness, 32, 32]}
        />
        <meshBasicMaterial />
      </mesh>

      <group ref={groupRef}>
        {blocks.map((block, i) => (
          <RoundedBox
            key={`${block.ring}-${block.index}`}
            ref={(mesh: Mesh | null) => {
              blockRefs.current[i] = mesh
            }}
            args={block.size}
            radius={CONFIG.sphere.bevel * block.size[2]}
            smoothness={3}
            position={block.position}
            quaternion={block.quaternion}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={textures.map}
              normalMap={textures.normalMap}
              normalScale={normalScale}
              roughnessMap={textures.roughnessMap}
              color={CONFIG.material.color}
              roughness={CONFIG.material.roughness}
              metalness={CONFIG.material.metalness}
              sheen={CONFIG.material.sheen}
              sheenColor={CONFIG.material.sheenColor}
              sheenRoughness={CONFIG.material.sheenRoughness}
              emissive={CONFIG.material.emissive}
              emissiveIntensity={CONFIG.material.emissiveBase}
            />
          </RoundedBox>
        ))}
      </group>
    </group>
  )
}
