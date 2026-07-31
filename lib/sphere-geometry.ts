import { Matrix4, Quaternion, Vector3 } from 'three'
import { CONFIG } from './config'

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
  /** Вырезается каждый N-й кирпич. 0 — сплошная сфера без отверстий */
  holeStep: number
  /** Сдвиг узора между соседними рядами: 1 даёт диагональ */
  holeSkew: number
}

/**
 * Есть ли на этом месте отверстие.
 *
 * Отверстия не вырезаются геометрически — вместо этого просто
 * не ставится каждый N-й кирпич. Края получаются идеально ровными
 * (это же целый блок), узор строго регулярный, и никакой случайности.
 * Сдвиг по рядам не даёт дыркам выстроиться в вертикальные колонны.
 */
export function isHole(
  ring: number,
  index: number,
  holeStep: number,
  holeSkew: number
): boolean {
  if (holeStep <= 1) return false
  return (index + ring * holeSkew) % holeStep === 0
}

// Переиспользуемые векторы: пересоздавать их в цикле незачем
const normalAxis = new Vector3()
const tangentAxis = new Vector3()
const bitangentAxis = new Vector3()
const basis = new Matrix4()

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
  const holeStep = options.holeStep ?? CONFIG.holes.step
  const holeSkew = options.holeSkew ?? CONFIG.holes.skew

  const blocks: Block[] = []
  // Высота кольца по меридиану — одинакова для всех колец
  const ringHeight = (Math.PI * radius) / rings
  const quaternion = new Quaternion()

  for (let ring = 0; ring < rings; ring++) {
    // Полярный угол берётся в середине кольца
    const theta = ((ring + 0.5) * Math.PI) / rings
    const ringRadius = radius * Math.sin(theta)
    const circumference = 2 * Math.PI * ringRadius
    const count = Math.max(1, Math.round(circumference / ringHeight))
    // Кирпичная перевязка: каждый второй ряд сдвинут на полшага
    const phaseShift = ((ring % 2) * Math.PI) / count

    for (let index = 0; index < count; index++) {
      if (isHole(ring, index, holeStep, holeSkew)) continue

      const phi = (index * 2 * Math.PI) / count + phaseShift
      const dir: [number, number, number] = [
        Math.sin(theta) * Math.cos(phi),
        Math.cos(theta),
        Math.sin(theta) * Math.sin(phi),
      ]

      /*
       * Поворот блока задаётся полным набором из трёх осей, а не просто
       * направлением «наружу». Если задать только направление, поворот
       * блока вокруг собственной нормали останется произвольным, и блоки
       * встанут вкривь — как это и было в первой версии.
       *
       * Оси: X идёт вдоль кольца (ширина блока), Y вдоль меридиана
       * (высота блока), Z наружу от центра сферы (толщина блока).
       * Порядок совпадает с полем size, поэтому блок ложится в кладку
       * ровно.
       */
      normalAxis.set(dir[0], dir[1], dir[2])
      tangentAxis.set(-Math.sin(phi), 0, Math.cos(phi))
      bitangentAxis.crossVectors(normalAxis, tangentAxis).normalize()

      basis.makeBasis(tangentAxis, bitangentAxis, normalAxis)
      quaternion.setFromRotationMatrix(basis)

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
