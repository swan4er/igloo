'use client'

import { useRef } from 'react'
import { Scene } from '@/components/scene/Scene'
import { SceneBoundary } from '@/components/scene/SceneBoundary'
import { CameraRig } from '@/components/scene/CameraRig'
import { Sphere } from '@/components/scene/Sphere'
import { Terrain } from '@/components/scene/Terrain'
import { Snowfall } from '@/components/scene/Snowfall'
import { GroundFog } from '@/components/scene/GroundFog'
import { Effects } from '@/components/scene/Effects'
import { Hud } from '@/components/hud/Hud'
import { useScrollProgress } from '@/lib/scroll-progress'
import { CONFIG } from '@/lib/config'
import { HowSphere } from '@/components/landing/HowSphere'
import { HowSnow } from '@/components/landing/HowSnow'
import { HowLight } from '@/components/landing/HowLight'
import { HowScroll } from '@/components/landing/HowScroll'
import { FrameCost } from '@/components/landing/FrameCost'
import { Footer } from '@/components/landing/Footer'

export default function Home() {
  const sectionRef = useRef<HTMLElement>(null)
  useScrollProgress(sectionRef)

  return (
    <main>
      <section ref={sectionRef} className="relative z-0 h-[400vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <SceneBoundary>
            <Scene>
              <CameraRig />
              <Terrain />
              <Sphere />
              {CONFIG.debug.snowfall && <Snowfall />}
              {CONFIG.debug.groundFog && <GroundFog />}
              {CONFIG.debug.postprocessing && <Effects />}
            </Scene>
          </SceneBoundary>
          <Hud />
        </div>
      </section>

      {/*
        Лендинг наезжает на хвост сцены.

        Прилипший холст держится до конца своей секции, и последний
        отрезок прокрутки зритель смотрит на кадр, уже залитый цветом.
        Отрицательный отступ подтягивает страницу вверх, и она выезжает
        снизу поверх этого хвоста. Слой выше сцены обязателен: без него
        холст рисуется поверх текста.
      */}
      <div
        className="relative z-10 bg-surface"
        style={{ marginTop: `-${CONFIG.landing.overlap * 100}vh` }}
      >
        <HowSphere />
        <HowSnow />
        <HowLight />
        <HowScroll />
        <FrameCost />
        <Footer />
      </div>
    </main>
  )
}
