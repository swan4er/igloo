import { create } from 'zustand'
import type { Mesh } from 'three'
import { CONFIG } from './config'

export type Phase = 'scene' | 'glitch' | 'landing'
export type Quality = 'high' | 'low'

/** Чистая функция: какая фаза соответствует прогрессу прокрутки */
export function phaseFromProgress(progress: number): Phase {
  if (progress >= CONFIG.phases.landingStart) return 'landing'
  if (progress >= CONFIG.phases.glitchStart) return 'glitch'
  return 'scene'
}

type SceneState = {
  /**
   * Прогресс прокрутки 0..1. Обновляется до 60 раз в секунду,
   * поэтому компоненты НЕ должны на него подписываться —
   * читайте его через useSceneStore.getState().progress внутри useFrame.
   */
  progress: number
  /** Меняется трижды за сессию, на неё подписываться можно */
  phase: Phase
  quality: Quality
  /**
   * Светящееся ядро внутри сферы. Постобработка рисует от него лучи,
   * а живёт оно в другом компоненте — поэтому ссылка кладётся сюда.
   */
  coreMesh: Mesh | null
  setProgress: (progress: number) => void
  setQuality: (quality: Quality) => void
  setCoreMesh: (mesh: Mesh | null) => void
}

export const useSceneStore = create<SceneState>((set, get) => ({
  progress: 0,
  phase: 'scene',
  quality: 'high',
  coreMesh: null,
  setProgress: (raw) => {
    const progress = Math.min(1, Math.max(0, raw))
    const phase = phaseFromProgress(progress)
    if (phase === get().phase) set({ progress })
    else set({ progress, phase })
  },
  setQuality: (quality) => set({ quality }),
  setCoreMesh: (coreMesh) => set({ coreMesh }),
}))
