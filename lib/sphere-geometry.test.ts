import { describe, it, expect } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import {
  buildSphereBlocks,
  holeIndices,
  isWindowRing,
} from './sphere-geometry'

const WINDOWS = {
  polarHoles: true,
  sideHoles: 4,
  holeRings: 2,
  holeWidth: 2,
}

describe('holeIndices', () => {
  it('макушка и дно снимаются целиком', () => {
    expect(holeIndices(0, 12, 4, WINDOWS).size).toBe(4)
    expect(holeIndices(11, 12, 4, WINDOWS).size).toBe(4)
  })

  it('без полярных окон макушка остаётся закрытой', () => {
    const closed = { ...WINDOWS, polarHoles: false }
    expect(holeIndices(0, 12, 4, closed).size).toBe(0)
  })

  it('боковые окна стоят только на экваторе', () => {
    // При двенадцати кольцах и высоте окна в два ряда это ряды 5 и 6
    expect(holeIndices(5, 12, 24, WINDOWS).size).toBe(8)
    expect(holeIndices(6, 12, 24, WINDOWS).size).toBe(8)
    // Соседние ряды кладки остаются сплошными
    expect(holeIndices(4, 12, 24, WINDOWS).size).toBe(0)
    expect(holeIndices(7, 12, 24, WINDOWS).size).toBe(0)
  })

  it('каждое боковое окно шириной ровно в заданное число кирпичей', () => {
    // Обход строго по кругу: одно из окон обязательно заворачивается
    // через ноль, и обычная сортировка разорвала бы его пополам
    const count = 24
    const holes = holeIndices(5, 12, count, WINDOWS)
    const starts = [...holes].filter(
      (index) => !holes.has((index - 1 + count) % count)
    )

    expect(starts).toHaveLength(WINDOWS.sideHoles)
    for (const start of starts) {
      for (let offset = 0; offset < WINDOWS.holeWidth; offset++) {
        expect(holes.has((start + offset) % count)).toBe(true)
      }
      // и ни одним кирпичом шире
      expect(holes.has((start + WINDOWS.holeWidth) % count)).toBe(false)
    }
  })

  it('окна разнесены по окружности поровну', () => {
    const count = 24
    const holes = holeIndices(5, 12, count, WINDOWS)
    const starts = [...holes]
      .filter((index) => !holes.has((index - 1 + count) % count))
      .sort((a, b) => a - b)
    const gaps = starts.map(
      (start, i) => (starts[(i + 1) % starts.length] - start + count) % count
    )
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1)
  })

  it('в узком кольце окна не прорезаются', () => {
    // Иначе от кладки в этом ряду ничего не останется
    expect(holeIndices(5, 12, 8, WINDOWS).size).toBe(0)
  })

  it('окно не разъезжается лесенкой между рядами', () => {
    // Кирпичи в рядах окна обязаны стоять строго друг под другом.
    // Именно перевязка со сдвигом на полкирпича превращала окно 2×2
    // в лесенку, поэтому в рядах с окнами она отключена.
    const blocks = buildSphereBlocks()
    const windowRings = [...new Set(blocks.map((b) => b.ring))].filter((ring) =>
      isWindowRing(ring, 12, WINDOWS.holeRings)
    )
    expect(windowRings.length).toBe(WINDOWS.holeRings)

    const longitudes = windowRings.map((ring) => {
      const first = blocks
        .filter((b) => b.ring === ring)
        .sort((a, b) => a.index - b.index)[0]
      return Math.atan2(first.position[2], first.position[0])
    })

    // Все ряды окна начинаются на одной долготе
    for (const longitude of longitudes) {
      expect(longitude).toBeCloseTo(longitudes[0], 6)
    }
  })

  it('детерминирован', () => {
    expect([...holeIndices(5, 12, 24, WINDOWS)]).toEqual([
      ...holeIndices(5, 12, 24, WINDOWS),
    ])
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
    const blocks = buildSphereBlocks({ gap, polarHoles: false, sideHoles: 0 })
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
    const few = buildSphereBlocks({ rings: 6, polarHoles: false, sideHoles: 0 })
    const many = buildSphereBlocks({ rings: 14, polarHoles: false, sideHoles: 0 })
    expect(many.length).toBeGreaterThan(few.length)
  })

  it('чем шире окна, тем меньше остаётся кирпичей', () => {
    /*
     * Число окон и колец задаём явно.
     *
     * В настройках окон может стоять ноль, и тогда ширина ни на что не
     * влияет. А на редкой сетке срабатывает защита: окно шире половины
     * кольца не вырезается вовсе, и широкое окно оставляет больше
     * кирпичей, чем узкое. Колец берём с запасом, чтобы проверять
     * именно зависимость, а не эту защиту.
     */
    const counts = [1, 2, 3].map(
      (holeWidth) =>
        buildSphereBlocks({ rings: 16, sideHoles: 4, holeWidth }).length
    )
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeLessThan(counts[i - 1])
    }
  })

  it('окна вырезают заметную, но небольшую часть кладки', () => {
    const solid = buildSphereBlocks({ polarHoles: false, sideHoles: 0 }).length
    const withWindows = buildSphereBlocks().length
    const removed = (solid - withWindows) / solid
    expect(removed).toBeGreaterThan(0.02)
    expect(removed).toBeLessThan(0.2)
  })
})
