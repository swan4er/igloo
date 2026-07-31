import { describe, it, expect } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import { buildSphereBlocks, isHole } from './sphere-geometry'

describe('isHole', () => {
  it('при шаге меньше двух отверстий нет вовсе', () => {
    for (let ring = 0; ring < 12; ring++) {
      for (let index = 0; index < 20; index++) {
        expect(isHole(ring, index, 0, 1)).toBe(false)
        expect(isHole(ring, index, 1, 1)).toBe(false)
      }
    }
  })

  it('вырезает ровно каждый N-й кирпич', () => {
    for (const step of [3, 4, 5]) {
      let holes = 0
      const total = 600
      for (let index = 0; index < total; index++) {
        if (isHole(0, index, step, 0)) holes++
      }
      expect(holes).toBe(total / step)
    }
  })

  it('узор сдвигается по рядам, а не встаёт колоннами', () => {
    // При сдвиге 1 отверстие в соседнем ряду обязано оказаться
    // на другом месте — иначе дырки выстроятся вертикально
    for (let index = 0; index < 30; index++) {
      const inThisRing = isHole(4, index, 3, 1)
      const inNextRing = isHole(5, index, 3, 1)
      expect(inThisRing && inNextRing).toBe(false)
    }
  })

  it('детерминирован', () => {
    expect(isHole(3, 7, 3, 1)).toBe(isHole(3, 7, 3, 1))
  })
})

describe('buildSphereBlocks', () => {
  it('детерминирован: два вызова дают идентичный результат', () => {
    expect(buildSphereBlocks()).toEqual(buildSphereBlocks())
  })

  it('все блоки лежат на сфере заданного радиуса', () => {
    const blocks = buildSphereBlocks({ radius: 5 })
    expect(blocks.length).toBeGreaterThan(0)
    for (const { position } of blocks) {
      expect(Math.hypot(...position)).toBeCloseTo(5, 6)
    }
  })

  it('кватернионы нормированы', () => {
    for (const { quaternion } of buildSphereBlocks()) {
      expect(Math.hypot(...quaternion)).toBeCloseTo(1, 6)
    }
  })

  it('блок повёрнут лицом от центра сферы', () => {
    for (const { position, quaternion } of buildSphereBlocks()) {
      // Локальная ось Z блока (его толщина) после поворота обязана
      // совпасть с направлением из центра сферы наружу
      const forward = new Vector3(0, 0, 1).applyQuaternion(
        new Quaternion(...quaternion)
      )
      const outward = new Vector3(...position).normalize()
      expect(forward.dot(outward)).toBeCloseTo(1, 5)
    }
  })

  it('блоки не перекошены: ширина идёт строго вдоль кольца', () => {
    // Локальная ось X блока (его ширина) обязана лежать в горизонтальной
    // плоскости — как кирпич в кладке. Именно эта проверка ловит поворот
    // блока вокруг собственной нормали, из-за которого блоки встают вкривь.
    for (const { quaternion } of buildSphereBlocks()) {
      const width = new Vector3(1, 0, 0).applyQuaternion(
        new Quaternion(...quaternion)
      )
      expect(Math.abs(width.y)).toBeLessThan(1e-6)
    }
  })

  it('блоки не пересекаются: соседи по кольцу разнесены на зазор', () => {
    const gap = 0.2
    const blocks = buildSphereBlocks({ gap, holeStep: 0 })
    const byRing = new Map<number, typeof blocks>()
    for (const block of blocks) {
      const list = byRing.get(block.ring) ?? []
      list.push(block)
      byRing.set(block.ring, list)
    }
    for (const list of byRing.values()) {
      if (list.length < 2) continue
      const sorted = [...list].sort((a, b) => a.index - b.index)
      for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i]
        const b = sorted[(i + 1) % sorted.length]
        const distance = Math.hypot(
          a.position[0] - b.position[0],
          a.position[1] - b.position[1],
          a.position[2] - b.position[2]
        )
        // расстояние между центрами должно быть больше суммы полуширин
        expect(distance).toBeGreaterThan((a.size[0] + b.size[0]) / 2)
      }
    }
  })

  it('количество блоков растёт при увеличении числа колец', () => {
    const few = buildSphereBlocks({ rings: 6, holeStep: 0 })
    const many = buildSphereBlocks({ rings: 14, holeStep: 0 })
    expect(many.length).toBeGreaterThan(few.length)
  })

  it('отверстия убирают примерно нужную долю кирпичей', () => {
    const solid = buildSphereBlocks({ holeStep: 0 }).length
    const perforated = buildSphereBlocks({ holeStep: 3, holeSkew: 1 }).length
    const removed = (solid - perforated) / solid
    expect(removed).toBeGreaterThan(0.25)
    expect(removed).toBeLessThan(0.4)
  })

  it('чем больше шаг, тем меньше отверстий', () => {
    const counts = [3, 4, 6].map(
      (holeStep) => buildSphereBlocks({ holeStep }).length
    )
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeGreaterThan(counts[i - 1])
    }
  })
})
