'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import {
  Color,
  Vector2,
  type AmbientLight,
  type Group,
  type PointLight,
} from 'three'
import { buildSphereBlocks } from '@/lib/sphere-geometry'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { useMaterialTextures } from '@/lib/use-material-textures'

export function Sphere() {
  const groupRef = useRef<Group>(null)
  const lightRef = useRef<PointLight>(null)
  const ambientRef = useRef<AmbientLight>(null)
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
   * значение яркости выше единицы попадает в порог свечения и в лучи,
   * а обычный белый они почти не замечают.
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

  /*
   * Внутренний свет разводится с землёй по слоям.
   *
   * Свет переносится на отдельный слой, и туда же добавляются кирпичи.
   * Земля на этом слое не значится, поэтому свет её просто не касается,
   * сколько бы силы ему ни дали. Без этого приёма выбор был бы плохой:
   * либо тусклая изнанка кладки, либо выбеленное пятно на снегу.
   */
  useEffect(() => {
    lightRef.current?.layers.set(CONFIG.coreLight.layer)
    ambientRef.current?.layers.set(CONFIG.coreLight.layer)
    groupRef.current?.traverse((object) => {
      object.layers.enable(CONFIG.coreLight.layer)
    })
  }, [blocks])

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += CONFIG.sphere.spin * delta
    }
  })

  return (
    <group
      position={[0, CONFIG.sphere.hoverHeight, 0]}
      rotation={[0, 0, CONFIG.sphere.tilt]}
    >
      {/* Источник света внутри — именно он подсвечивает щели и отверстия */}
      <pointLight
        ref={lightRef}
        color={CONFIG.coreLight.color}
        intensity={CONFIG.coreLight.intensity}
        distance={CONFIG.coreLight.distance}
      />

      {/* Рассеянный свет достаёт до боковых граней кирпичей: точечный
          из центра идёт вдоль них и осветить их не может */}
      <ambientLight
        ref={ambientRef}
        color={CONFIG.coreLight.color}
        intensity={CONFIG.coreLight.ambient}
      />

      {/* Светящееся ядро. Само по себе оно почти не видно за блоками,
          но именно от него постобработка рисует лучи, пробивающиеся
          наружу через окна */}
      <mesh>
        <sphereGeometry args={[CONFIG.coreLight.coreRadius, 24, 24]} />
        <meshBasicMaterial color={coreColor} toneMapped={false} />
      </mesh>

      <group ref={groupRef}>
        {blocks.map((block) => (
          <RoundedBox
            key={`${block.ring}-${block.index}`}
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
