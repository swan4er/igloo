import { describe, it, expect } from 'vitest'
import { computeProgress } from './scroll-progress'

// Секция начинается в самом верху страницы, её высота 4 экрана по 800px
const TOP = 0
const HEIGHT = 3200
const VIEWPORT = 800

describe('computeProgress', () => {
  it('в начале секции даёт 0', () => {
    expect(computeProgress(TOP, HEIGHT, 0, VIEWPORT)).toBe(0)
  })

  it('в конце секции даёт 1', () => {
    // прокручиваемая длина = 3200 - 800 = 2400
    expect(computeProgress(TOP, HEIGHT, 2400, VIEWPORT)).toBe(1)
  })

  it('на середине даёт 0.5', () => {
    expect(computeProgress(TOP, HEIGHT, 1200, VIEWPORT)).toBeCloseTo(0.5, 6)
  })

  it('не выходит за границы при прокрутке дальше секции', () => {
    expect(computeProgress(TOP, HEIGHT, 99999, VIEWPORT)).toBe(1)
    expect(computeProgress(TOP, HEIGHT, -500, VIEWPORT)).toBe(0)
  })

  it('учитывает смещение секции от верха страницы', () => {
    expect(computeProgress(1000, HEIGHT, 1000, VIEWPORT)).toBe(0)
    expect(computeProgress(1000, HEIGHT, 2200, VIEWPORT)).toBeCloseTo(0.5, 6)
  })

  it('не делит на ноль, если секция не выше экрана', () => {
    expect(computeProgress(TOP, 800, 0, VIEWPORT)).toBe(0)
    expect(computeProgress(TOP, 400, 100, VIEWPORT)).toBe(0)
  })

  it('монотонно растёт вместе с прокруткой', () => {
    let prev = -1
    for (let y = 0; y <= 2400; y += 100) {
      const value = computeProgress(TOP, HEIGHT, y, VIEWPORT)
      expect(value).toBeGreaterThanOrEqual(prev)
      prev = value
    }
  })
})
