import { describe, it, expect, beforeEach } from 'vitest'
import { phaseFromProgress, useSceneStore } from './store'

describe('phaseFromProgress', () => {
  it('до порога глитча — фаза сцены', () => {
    expect(phaseFromProgress(0)).toBe('scene')
    expect(phaseFromProgress(0.5)).toBe('scene')
    expect(phaseFromProgress(0.91)).toBe('scene')
  })

  it('на пороге глитча и выше — фаза глитча', () => {
    expect(phaseFromProgress(0.92)).toBe('glitch')
    expect(phaseFromProgress(0.99)).toBe('glitch')
  })

  it('на самом конце — фаза лендинга', () => {
    expect(phaseFromProgress(0.995)).toBe('landing')
    expect(phaseFromProgress(1)).toBe('landing')
  })

  it('монотонен: фаза не откатывается при росте прогресса', () => {
    const order = { scene: 0, glitch: 1, landing: 2 }
    let prev = -1
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const current = order[phaseFromProgress(Math.min(p, 1))]
      expect(current).toBeGreaterThanOrEqual(prev)
      prev = current
    }
  })
})

describe('useSceneStore', () => {
  beforeEach(() => {
    useSceneStore.setState({ progress: 0, phase: 'scene', quality: 'high' })
  })

  it('setProgress сохраняет прогресс и пересчитывает фазу', () => {
    useSceneStore.getState().setProgress(0.95)
    expect(useSceneStore.getState().progress).toBe(0.95)
    expect(useSceneStore.getState().phase).toBe('glitch')
  })

  it('setProgress не меняет фазу, пока прогресс в тех же границах', () => {
    useSceneStore.getState().setProgress(0.1)
    const phaseAfterFirst = useSceneStore.getState().phase
    useSceneStore.getState().setProgress(0.2)
    expect(useSceneStore.getState().phase).toBe(phaseAfterFirst)
    expect(useSceneStore.getState().progress).toBe(0.2)
  })

  it('прогресс зажимается в диапазон [0, 1]', () => {
    useSceneStore.getState().setProgress(-5)
    expect(useSceneStore.getState().progress).toBe(0)
    useSceneStore.getState().setProgress(17)
    expect(useSceneStore.getState().progress).toBe(1)
  })

  it('setQuality меняет режим качества', () => {
    useSceneStore.getState().setQuality('low')
    expect(useSceneStore.getState().quality).toBe('low')
  })
})
