import { describe, it, expect } from 'vitest'
import { hash01 } from './hash'

describe('hash01', () => {
  it('возвращает число в диапазоне [0, 1)', () => {
    for (let i = 0; i < 1000; i++) {
      const v = hash01(i)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('детерминирован: одинаковый вход даёт одинаковый выход', () => {
    expect(hash01(42)).toBe(hash01(42))
    expect(hash01(7, 3)).toBe(hash01(7, 3))
  })

  it('разные входы дают разные значения', () => {
    expect(hash01(1)).not.toBe(hash01(2))
    expect(hash01(1, 0)).not.toBe(hash01(1, 1))
  })

  it('распределён достаточно равномерно', () => {
    const buckets = new Array(10).fill(0)
    for (let i = 0; i < 10000; i++) buckets[Math.floor(hash01(i) * 10)]++
    for (const count of buckets) {
      expect(count).toBeGreaterThan(700)
      expect(count).toBeLessThan(1300)
    }
  })
})
