'use client'

import { Html, useProgress } from '@react-three/drei'

export function Loader() {
  const { progress } = useProgress()
  return (
    <Html center>
      <div className="whitespace-nowrap text-xs tracking-widest text-slate-300">
        {Math.round(progress)}%
      </div>
    </Html>
  )
}
