import { describe, it, expect, beforeEach } from 'vitest'
import { CONFIG } from './config'
import { phaseFromProgress, useSceneStore } from './store'

describe('phaseFromProgress', () => {
  // Пороги берутся из настроек: их подбирают на глаз, и прибивать
  // их числами в тесте значит ломать его при каждой правке кадра
  const { glitchStart, landingStart } = CONFIG.phases

  it('до порога перехода — фаза сцены', () => {
    expect(phaseFromProgress(0)).toBe('scene')
    expect(phaseFromProgress(glitchStart / 2)).toBe('scene')
    expect(phaseFromProgress(glitchStart - 0.001)).toBe('scene')
  })

  it('на пороге перехода и выше — фаза перехода', () => {
    expect(phaseFromProgress(glitchStart)).toBe('glitch')
    expect(phaseFromProgress(landingStart - 0.001)).toBe('glitch')
  })

  it('на самом конце — фаза лендинга', () => {
    expect(phaseFromProgress(landingStart)).toBe('landing')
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
    const inTransition = CONFIG.phases.glitchStart + 0.01
    useSceneStore.getState().setProgress(inTransition)
    expect(useSceneStore.getState().progress).toBe(inTransition)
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
