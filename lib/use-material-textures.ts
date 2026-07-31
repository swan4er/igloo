'use client'

import { useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { NoColorSpace, RepeatWrapping, SRGBColorSpace } from 'three'
import { CONFIG } from './config'
import { useSceneStore } from './store'

/**
 * Загружает комплект PBR-карт: цвет, нормали, шероховатость.
 * Разрешение выбирается по текущему режиму качества, поэтому на слабой
 * машине и на телефоне грузятся карты 1K вместо 2K.
 */
export function useMaterialTextures(name: string, repeat: number) {
  const quality = useSceneStore((state) => state.quality)
  const maxAnisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())
  const size =
    quality === 'high' ? CONFIG.quality.textureSize : CONFIG.low.textureSize
  const base = `/textures/${name}-${size}`

  const textures = useTexture({
    map: `${base}-color.webp`,
    normalMap: `${base}-normal.webp`,
    roughnessMap: `${base}-roughness.webp`,
  })

  useMemo(() => {
    // Карта цвета хранит именно цвет, остальные — числовые данные.
    // Если перепутать цветовое пространство, картинка выцветет
    // или, наоборот, станет пережжённой.
    textures.map.colorSpace = SRGBColorSpace
    textures.normalMap.colorSpace = NoColorSpace
    textures.roughnessMap.colorSpace = NoColorSpace

    for (const texture of Object.values(textures)) {
      texture.wrapS = RepeatWrapping
      texture.wrapT = RepeatWrapping
      texture.repeat.set(repeat, repeat)
      /*
       * Анизотропная фильтрация. Без неё земля мылится, и никакое
       * разрешение текстуры не спасает: поверхность видна под очень
       * скользящим углом, и видеокарта берёт слишком размытый уровень
       * уменьшенной копии. Это первое, что нужно проверять, когда
       * «текстуры 4K, а всё равно мыло».
       */
      texture.anisotropy = maxAnisotropy
      texture.needsUpdate = true
    }
  }, [textures, repeat, maxAnisotropy])

  return textures
}
