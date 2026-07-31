import { describe, it, expect } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import {
  buildSphereBlocks,
  isInWindow,
  windowDirections,
  type WindowPreset,
} from './sphere-geometry'

/** Поворот вектора вокруг оси Y на заданный угол */
function rotateY(
  v: [number, number, number],
  angle: number
): [number, number, number] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]
}

/** Поворот вектора вокруг оси X на заданный угол */
function rotateX(
  v: [number, number, number],
  angle: number
): [number, number, number] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]
}

/** Равномерная сетка направлений на сфере для проверок симметрии */
function sampleDirections(count: number): [number, number, number][] {
  const out: [number, number, number][] = []
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = i * 2.399963229728653
    out.push([r * Math.cos(theta), y, r * Math.sin(theta)])
  }
  return out
}

describe('windowDirections', () => {
  it('даёт правильное количество направлений', () => {
    expect(windowDirections('axes6')).toHaveLength(6)
    expect(windowDirections('equator4')).toHaveLength(4)
    expect(windowDirections('icosa12')).toHaveLength(12)
    // Тридцать равноправных вершин икосододекаэдра
    expect(windowDirections('perforated')).toHaveLength(30)
  })

  it('перфорация распределена равномерно', () => {
    // У каждого отверстия сосед должен находиться примерно на одном
    // и том же расстоянии: если распределение перекошено, разброс
    // ближайших соседей будет большим
    const dirs = windowDirections('perforated')
    const nearest = dirs.map((a) => {
      let best = -1
      for (const b of dirs) {
        if (a === b) continue
        const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
        if (dot > best) best = dot
      }
      return Math.acos(Math.min(1, best))
    })
    const min = Math.min(...nearest)
    const max = Math.max(...nearest)
    expect(max - min).toBeLessThan(0.15)
  })

  it('все направления единичной длины', () => {
    for (const preset of [
      'axes6',
      'equator4',
      'icosa12',
      'perforated',
    ] as WindowPreset[]) {
      for (const [x, y, z] of windowDirections(preset)) {
        expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6)
      }
    }
  })
})

describe('isInWindow — симметрия', () => {
  it('equator4 инвариантен к повороту на 90° вокруг вертикали', () => {
    for (const dir of sampleDirections(500)) {
      const rotated = rotateY(dir, Math.PI / 2)
      expect(isInWindow(rotated, 'equator4', 0.4)).toBe(
        isInWindow(dir, 'equator4', 0.4)
      )
    }
  })

  it('axes6 инвариантен к поворотам на 90° вокруг вертикали и вокруг X', () => {
    for (const dir of sampleDirections(500)) {
      expect(isInWindow(rotateY(dir, Math.PI / 2), 'axes6', 0.4)).toBe(
        isInWindow(dir, 'axes6', 0.4)
      )
      expect(isInWindow(rotateX(dir, Math.PI / 2), 'axes6', 0.4)).toBe(
        isInWindow(dir, 'axes6', 0.4)
      )
    }
  })

  it('при нулевом угле окон нет', () => {
    for (const dir of sampleDirections(200)) {
      expect(isInWindow(dir, 'axes6', 0)).toBe(false)
    }
  })

  it('направление окна всегда внутри окна при положительном угле', () => {
    for (const dir of windowDirections('icosa12')) {
      expect(isInWindow(dir, 'icosa12', 0.1)).toBe(true)
    }
  })
})

describe('buildSphereBlocks', () => {
  it('детерминирован: два вызова дают идентичный результат', () => {
    const a = buildSphereBlocks()
    const b = buildSphereBlocks()
    expect(a).toEqual(b)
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
    const blocks = buildSphereBlocks({ gap, windowAngle: 0 })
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
    const few = buildSphereBlocks({ rings: 6, windowAngle: 0 })
    const many = buildSphereBlocks({ rings: 14, windowAngle: 0 })
    expect(many.length).toBeGreaterThan(few.length)
  })

  it('окна монотонно вырезают блоки при росте угла', () => {
    const counts = [0, 0.2, 0.4, 0.6].map(
      (windowAngle) => buildSphereBlocks({ windowAngle }).length
    )
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeLessThanOrEqual(counts[i - 1])
    }
    expect(counts[counts.length - 1]).toBeLessThan(counts[0])
  })

  it('нумерация блоков внутри кольца непрерывна до вырезания окон', () => {
    const blocks = buildSphereBlocks({ windowAngle: 0 })
    const byRing = new Map<number, number[]>()
    for (const block of blocks) {
      const list = byRing.get(block.ring) ?? []
      list.push(block.index)
      byRing.set(block.ring, list)
    }
    for (const indices of byRing.values()) {
      const sorted = [...indices].sort((a, b) => a - b)
      expect(sorted).toEqual(sorted.map((_, i) => i))
    }
  })
})
