import { describe, it, expect } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import { buildSphereBlocks, holeIndices } from './sphere-geometry'

describe('holeIndices', () => {
  it('без колонн отверстий нет вовсе', () => {
    expect(holeIndices(0, 24, 0, 0).size).toBe(0)
  })

  it('в узком кольце отверстий не делает', () => {
    // У полюсов кирпичей мало: дырки съели бы там всю шапку
    expect(holeIndices(0, 6, 6, 0).size).toBe(0)
    expect(holeIndices(0, 11, 6, 0).size).toBe(0)
  })

  it('ставит ровно столько отверстий, сколько задано колонн', () => {
    for (const count of [12, 17, 19, 24, 31]) {
      expect(holeIndices(3, count, 6, 0).size).toBe(6)
    }
  })

  it('отверстия стоят на одних и тех же меридианах во всех кольцах', () => {
    // Это и есть проверка симметрии. Раньше отверстий в кольце было
    // «сколько влезет», их количество плавало от кольца к кольцу,
    // и сфера выглядела обстрелянной дробью.
    const columns = 6
    for (let ring = 2; ring < 10; ring++) {
      const count = 14 + ring
      const brickShift = (ring % 2) * 0.5
      const longitudes = [...holeIndices(ring, count, columns, 0)]
        .map((index) => ((index + brickShift) / count) % 1)
        .sort((a, b) => a - b)

      longitudes.forEach((longitude, k) => {
        // Каждая дырка обязана попасть на свой меридиан с точностью
        // до половины кирпича
        expect(Math.abs(longitude - k / columns)).toBeLessThan(
          0.5 / count + 1e-9
        )
      })
    }
  })

  it('промежутки между отверстиями одинаковые, включая стык кольца', () => {
    for (const count of [17, 19, 21, 23, 24, 29]) {
      const holes = [...holeIndices(3, count, 6, 0)].sort((a, b) => a - b)
      const gaps = holes.map(
        (hole, i) => (holes[(i + 1) % holes.length] - hole + count) % count
      )
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1)
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(2)
    }
  })

  it('детерминирован', () => {
    expect([...holeIndices(3, 24, 6, 0)]).toEqual([...holeIndices(3, 24, 6, 0)])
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
      const forward = new Vector3(0, 0, 1).applyQuaternion(
        new Quaternion(...quaternion)
      )
      const outward = new Vector3(...position).normalize()
      expect(forward.dot(outward)).toBeCloseTo(1, 5)
    }
  })

  it('блоки не перекошены: ширина идёт строго вдоль кольца', () => {
    // Ловит поворот блока вокруг собственной нормали, из-за которого
    // кирпичи встают вкривь
    for (const { quaternion } of buildSphereBlocks()) {
      const width = new Vector3(1, 0, 0).applyQuaternion(
        new Quaternion(...quaternion)
      )
      expect(Math.abs(width.y)).toBeLessThan(1e-6)
    }
  })

  it('блоки не пересекаются: соседи по кольцу разнесены на зазор', () => {
    const gap = 0.2
    const blocks = buildSphereBlocks({ gap, holeColumns: 0 })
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
        expect(distance).toBeGreaterThan((a.size[0] + b.size[0]) / 2)
      }
    }
  })

  it('количество блоков растёт при увеличении числа колец', () => {
    const few = buildSphereBlocks({ rings: 6, holeColumns: 0 })
    const many = buildSphereBlocks({ rings: 14, holeColumns: 0 })
    expect(many.length).toBeGreaterThan(few.length)
  })

  it('чем больше колонн, тем меньше остаётся кирпичей', () => {
    const counts = [4, 6, 9].map(
      (holeColumns) => buildSphereBlocks({ holeColumns }).length
    )
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeLessThan(counts[i - 1])
    }
  })
})
