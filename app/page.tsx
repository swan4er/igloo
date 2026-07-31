'use client'

import { useRef } from 'react'
import { Scene } from '@/components/scene/Scene'
import { Hud } from '@/components/hud/Hud'
import { useScrollProgress } from '@/lib/scroll-progress'

export default function Home() {
  const sectionRef = useRef<HTMLElement>(null)
  useScrollProgress(sectionRef)

  return (
    <main>
      <section ref={sectionRef} className="relative h-[400vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <Scene>
            <mesh position={[0, 4.2, 0]}>
              <sphereGeometry args={[2, 32, 32]} />
              <meshStandardMaterial color="#c9d6e4" roughness={0.7} />
            </mesh>
          </Scene>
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
