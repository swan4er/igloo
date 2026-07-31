'use client'

import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { Loader } from './Loader'
import { NoWebGL } from './NoWebGL'
import { Sky } from './Sky'

/** Есть ли в браузере рабочий WebGL */
function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      canvas.getContext('webgl2') ??
        canvas.getContext('webgl') ??
        canvas.getContext('experimental-webgl')
    )
  } catch {
    return false
  }
}

export function Scene({ children }: { children?: ReactNode }) {
  const quality = useSceneStore((state) => state.quality)
  const setQuality = useSceneStore((state) => state.setQuality)
  const shadows =
    CONFIG.debug.shadows &&
    (quality === 'high' ? CONFIG.quality.shadows : CONFIG.low.shadows)
  const [supported, setSupported] = useState<boolean | null>(null)

  useEffect(() => {
    setSupported(detectWebGL())
    /*
     * На телефонах и планшетах сразу включаем облегчённый режим.
     * Ждать, пока счётчик кадров сам заметит просадку, — значит
     * показать человеку несколько секунд тормозов.
     */
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches
    if (coarsePointer || window.innerWidth < 768) setQuality('low')
  }, [setQuality])

  // На сервере и до проверки ничего не рисуем, чтобы разметка совпала
  if (supported === null) return null
  if (!supported) return <NoWebGL />

  return (
    <Canvas
      /*
       * Режим отрисовки не переключается на ходу. Раньше на фазе
       * лендинга он менялся на «never», чтобы сцена не тратила ресурсы,
       * но смена этого свойства заставляет холст перенастроиться, и он
       * успевает отрисовать один кадр с исходным положением камеры.
       * На экране это читалось как рывок в самом конце перехода.
       */
      frameloop="always"
      dpr={quality === 'high' ? CONFIG.quality.dprHigh : CONFIG.quality.dprLow}
      camera={{
        fov: CONFIG.camera.fov,
        position: CONFIG.camera.positions[0],
        near: 0.1,
        far: 600,
      }}
      gl={{ antialias: true }}
      // 'percentage', а не 'soft': мягкий вариант объявлен устаревшим
      // в three.js и молча подменяется на этот же
      shadows={shadows ? 'percentage' : false}
    >
      <color attach="background" args={[CONFIG.fog.color]} />
      <fogExp2 attach="fog" args={[CONFIG.fog.color, CONFIG.fog.density]} />

      <Suspense fallback={<Loader />}>
        {/* Небо: градиентный купол за всей сценой */}
        <Sky />
        {/* Панорама снежного поля задаёт весь свет и отражения.
            Файл локальный: его кладёт `npm run assets` */}
        <Environment files={CONFIG.textures.hdri} environmentIntensity={0.85} />
        <ambientLight intensity={0.25} />
        {/* Солнце стоит низко и отбрасывает тени — без теней
            следы на снегу почти не читаются */}
        <directionalLight
          position={CONFIG.sun.position}
          intensity={CONFIG.sun.intensity}
          color={CONFIG.sun.color}
          castShadow={shadows}
          shadow-mapSize={[CONFIG.sun.shadowMapSize, CONFIG.sun.shadowMapSize]}
          shadow-camera-left={-CONFIG.sun.shadowArea}
          shadow-camera-right={CONFIG.sun.shadowArea}
          shadow-camera-top={CONFIG.sun.shadowArea}
          shadow-camera-bottom={-CONFIG.sun.shadowArea}
          shadow-camera-far={80}
          shadow-bias={-0.0008}
        />
        {children}
      </Suspense>
    </Canvas>
  )
}
