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

export default function Home() {
  const sectionRef = useRef<HTMLElement>(null)
  useScrollProgress(sectionRef)

  return (
    <main>
      <section ref={sectionRef} className="relative h-[400vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <SceneBoundary>
            <Scene>
              <CameraRig />
              <Terrain />
              <Sphere />
              <Snowfall />
              <GroundFog />
              <Effects />
            </Scene>
          </SceneBoundary>
          <Hud />
        </div>
      </section>

      <section className="flex h-screen items-center justify-center bg-[#0b0e12]">
        <p className="text-sm tracking-[0.3em] text-slate-400">
          ЗДЕСЬ БУДЕТ ЛЕНДИНГ
        </p>
      </section>
    </main>
  )
}
