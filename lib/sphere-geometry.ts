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
  /** Сколько колонн отверстий идёт по сфере. 0 — сплошная сфера */
  holeColumns: number
  /** Сдвиг колонн между рядами в долях шага: 0 — строго вертикально */
  holeSkew: number
}

/**
 * Номера кирпичей, которые не ставятся в этом кольце.
 *
 * Отверстия не вырезаются геометрически: просто не ставится часть
 * кирпичей, поэтому края отверстий ровные по определению.
 *
 * Главное здесь — отверстия привязаны к долготе, а не к количеству
 * кирпичей. Колонн отверстий всегда одно и то же число, и они стоят на
 * одних и тех же меридианах во всех кольцах, поэтому складываются в
 * ровные вертикальные линии.
 *
 * Так делать пришлось не сразу. Если раскладывать отверстия «через
 * каждые N кирпичей», их количество в кольце получается разным (в
 * широком кольце пять, в соседнем четыре — просто потому, что кирпичей
 * там меньше). Дырки перестают попадать друг под друга, и сфера
 * выглядит обстрелянной дробью, даже когда промежутки в каждом
 * отдельном кольце одинаковые.
 *
 * У полюсов, где кирпичей меньше чем вдвое больше числа колонн,
 * отверстий нет вовсе: иначе дырки съедят там почти всю шапку.
 */
export function holeIndices(
  ring: number,
  count: number,
  holeColumns: number,
  holeSkew: number
): Set<number> {
  const holes = new Set<number>()
  if (holeColumns < 1 || count < holeColumns * 2) return holes

  for (let column = 0; column < holeColumns; column++) {
    // Доля окружности, на которой стоит эта колонна
    const fraction = (column + ring * holeSkew) / holeColumns
    /*
     * Кладка в нечётных рядах сдвинута на полкирпича, поэтому долгота
     * блока равна (index + сдвиг) / count. Чтобы попасть в колонну,
     * этот сдвиг нужно вычесть — иначе отверстия в соседних рядах
     * разъедутся ровно на полкирпича.
     */
    const brickShift = (ring % 2) * 0.5
    const index = Math.round(fraction * count - brickShift)
    holes.add(((index % count) + count) % count)
  }

  return holes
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
  const holeColumns = options.holeColumns ?? CONFIG.holes.columns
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
    const holes = holeIndices(ring, count, holeColumns, holeSkew)

    for (let index = 0; index < count; index++) {
      if (holes.has(index)) continue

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
