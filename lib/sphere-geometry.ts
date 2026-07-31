import { Quaternion, Vector3 } from 'three'
import { CONFIG } from './config'

export type WindowPreset = 'axes6' | 'equator4' | 'icosa12'

export type Block = {
  /** Центр блока в локальных координатах сферы */
  position: [number, number, number]
  /** Поворот: лицевая грань смотрит от центра сферы */
  quaternion: [number, number, number, number]
  /** Ширина вдоль кольца, высота вдоль меридиана, толщина по нормали */
  size: [number, number, number]
  ring: number
  index: number
}

export type SphereOptions = {
  radius: number
  rings: number
  gap: number
  thickness: number
  preset: WindowPreset
  windowAngle: number
}

const PHI = (1 + Math.sqrt(5)) / 2

function normalize(v: [number, number, number]): [number, number, number] {
  const length = Math.hypot(v[0], v[1], v[2])
  return [v[0] / length, v[1] / length, v[2] / length]
}

/**
 * Направления, в которых прожигаются окна.
 * Взяты из правильных многогранников, поэтому симметрия
 * обеспечена самим построением — никакого шума и случайности.
 */
export function windowDirections(
  preset: WindowPreset
): [number, number, number][] {
  if (preset === 'equator4') {
    return [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ]
  }
  if (preset === 'axes6') {
    return [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ]
  }
  // Двенадцать вершин икосаэдра
  const raw: [number, number, number][] = []
  for (const s1 of [1, -1]) {
    for (const s2 of [1, -1]) {
      raw.push([0, s1 * 1, s2 * PHI])
      raw.push([s1 * 1, s2 * PHI, 0])
      raw.push([s1 * PHI, 0, s2 * 1])
    }
  }
  return raw.map(normalize)
}

/**
 * Попадает ли направление в одно из окон.
 * Окно — конус вокруг направления с угловым радиусом `angle`.
 */
export function isInWindow(
  dir: [number, number, number],
  preset: WindowPreset,
  angle: number
): boolean {
  if (angle <= 0) return false
  const unit = normalize(dir)
  const threshold = Math.cos(angle)
  for (const w of windowDirections(preset)) {
    const dot = unit[0] * w[0] + unit[1] * w[1] + unit[2] * w[2]
    if (dot > threshold) return true
  }
  return false
}

const FORWARD = new Vector3(0, 0, 1)

/**
 * Раскладывает блоки по сфере кольцами.
 * Кольца режутся по широте, число блоков в кольце пропорционально
 * длине его окружности, каждый второй ряд сдвинут на полблока —
 * чтобы швы не выстраивались в вертикальные линии, как в кладке.
 */
export function buildSphereBlocks(
  options: Partial<SphereOptions> = {}
): Block[] {
  const radius = options.radius ?? CONFIG.sphere.radius
  const rings = options.rings ?? CONFIG.sphere.rings
  const gap = options.gap ?? CONFIG.sphere.gap
  const thickness = options.thickness ?? CONFIG.sphere.thickness
  const preset = options.preset ?? CONFIG.windows.preset
  const windowAngle = options.windowAngle ?? CONFIG.windows.angle

  const blocks: Block[] = []
  // Высота кольца по меридиану — одинакова для всех колец
  const ringHeight = (Math.PI * radius) / rings
  const quaternion = new Quaternion()
  const direction = new Vector3()

  for (let ring = 0; ring < rings; ring++) {
    // Полярный угол берётся в середине кольца
    const theta = ((ring + 0.5) * Math.PI) / rings
    const ringRadius = radius * Math.sin(theta)
    const circumference = 2 * Math.PI * ringRadius
    const count = Math.max(1, Math.round(circumference / ringHeight))
    // Кирпичная перевязка: каждый второй ряд сдвинут на полшага
    const phaseShift = ((ring % 2) * Math.PI) / count

    for (let index = 0; index < count; index++) {
      const phi = (index * 2 * Math.PI) / count + phaseShift
      const dir: [number, number, number] = [
        Math.sin(theta) * Math.cos(phi),
        Math.cos(theta),
        Math.sin(theta) * Math.sin(phi),
      ]

      if (isInWindow(dir, preset, windowAngle)) continue

      direction.set(dir[0], dir[1], dir[2])
      quaternion.setFromUnitVectors(FORWARD, direction)

      const width = (circumference / count) * (1 - gap)
      const height = ringHeight * (1 - gap)

      blocks.push({
        position: [dir[0] * radius, dir[1] * radius, dir[2] * radius],
        quaternion: [quaternion.x, quaternion.y, quaternion.z, quaternion.w],
        size: [Math.max(width, 0.01), Math.max(height, 0.01), thickness],
        ring,
        index,
      })
    }
  }

  return blocks
}
