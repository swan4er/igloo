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
  /** Открыты ли макушка и дно сферы */
  polarHoles: boolean
  /** Сколько окон идёт по бокам, поровну по окружности */
  sideHoles: number
  /** Высота бокового окна в кирпичах */
  holeRings: number
  /** Ширина бокового окна в кирпичах */
  holeWidth: number
  /**
   * Сдвигать ли каждый второй ряд на полкирпича.
   *
   * В сцене перевязка нужна всегда. Выключается она только на схеме в
   * лендинге, чтобы можно было увидеть, во что превращается кладка без
   * неё: сплошные вертикальные швы от полюса до полюса.
   */
  bond: boolean
}

/**
 * Номера кирпичей, которые не ставятся в этом кольце.
 *
 * Отверстия не вырезаются геометрически: просто не ставится часть
 * кирпичей, поэтому края отверстий ровные по определению.
 *
 * Окон ровно шесть и стоят они там, где положено: одно на макушке,
 * одно снизу и четыре по бокам через девяносто градусов. Каждое
 * боковое окно — прямоугольник в два кирпича шириной и два ряда
 * высотой.
 *
 * Раскладывать отверстия по всей сфере — например «каждый N-й кирпич»
 * или колоннами — пробовали, и оба раза получалось плохо. В кольцах
 * разное количество кирпичей, поэтому отверстия либо не попадали друг
 * под друга, либо слипались, и сфера выглядела обстрелянной дробью.
 * Несколько заданных окон в заданных местах такой проблемы не имеют
 * по построению.
 */
/**
 * Проходит ли через это кольцо ряд боковых окон.
 *
 * Нужно в двух местах: чтобы прорезать в кольце окна и чтобы отключить
 * в нём кирпичную перевязку.
 */
export function isWindowRing(
  ring: number,
  rings: number,
  holeRings: number
): boolean {
  const first = Math.floor((rings - holeRings) / 2)
  return ring >= first && ring < first + holeRings
}

export function holeIndices(
  ring: number,
  rings: number,
  count: number,
  options: Pick<
    SphereOptions,
    'polarHoles' | 'sideHoles' | 'holeRings' | 'holeWidth'
  >
): Set<number> {
  const holes = new Set<number>()

  // Макушка и дно: верхнее и нижнее кольца снимаются целиком
  if (options.polarHoles && (ring === 0 || ring === rings - 1)) {
    for (let index = 0; index < count; index++) holes.add(index)
    return holes
  }

  if (options.sideHoles < 1 || options.holeWidth < 1) return holes
  if (!isWindowRing(ring, rings, options.holeRings)) return holes

  // Окно должно остаться окном: если оно шире половины кольца,
  // от кладки в этом ряду ничего не останется
  if (count < options.sideHoles * options.holeWidth * 2) return holes

  for (let window = 0; window < options.sideHoles; window++) {
    const start = Math.round(
      (window / options.sideHoles) * count - (options.holeWidth - 1) / 2
    )
    for (let offset = 0; offset < options.holeWidth; offset++) {
      holes.add((((start + offset) % count) + count) % count)
    }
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
  const bond = options.bond ?? true
  const holeOptions = {
    polarHoles: options.polarHoles ?? CONFIG.holes.polar,
    sideHoles: options.sideHoles ?? CONFIG.holes.sides,
    holeRings: options.holeRings ?? CONFIG.holes.rings,
    holeWidth: options.holeWidth ?? CONFIG.holes.width,
  }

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
    /*
     * Кирпичная перевязка: каждый второй ряд сдвинут на полкирпича,
     * чтобы швы не выстраивались в вертикальные линии.
     *
     * В рядах с окнами перевязка отключается. Иначе верхняя пара
     * кирпичей окна оказывается сдвинутой относительно нижней на
     * полблока, и вместо ровного прямоугольника получается лесенка.
     * Цена — в этих двух рядах швы совпадают, но на фоне окна
     * это незаметно.
     */
    const windowRing = isWindowRing(ring, rings, holeOptions.holeRings)
    const phaseShift =
      windowRing || !bond ? 0 : ((ring % 2) * Math.PI) / count
    const holes = holeIndices(ring, rings, count, holeOptions)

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
