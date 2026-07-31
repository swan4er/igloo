import { createNoise2D } from 'simplex-noise'
import { CONFIG } from './config'

/** Детерминированный генератор для шума: не Math.random */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

const noise2D = createNoise2D(seededRandom(CONFIG.relief.seed))

/**
 * Колокол с конечным радиусом: плавный купол внутри и ровно ноль за
 * его пределами.
 *
 * Обычная гауссова кривая для этого не годится: у неё бесконечный
 * хвост, и гора в сотне метров всё равно приподнимает землю под
 * сферой. Из-за такого хвоста объект однажды почти утонул в снегу.
 */
function bell(distanceSquared: number, radius: number): number {
  const t = distanceSquared / (radius * radius)
  if (t >= 1) return 0
  const falloff = 1 - t
  return falloff * falloff
}

/**
 * Высота снега в точке.
 *
 * Единственный источник истины о форме земли. Ею пользуются сразу трое:
 * сама земля строит по ней вершины, туман по ней стелется, а курсор по
 * ней находит место под собой. Пока эта формула жила внутри земли,
 * туман лежал плоским листом и резал холмы, а курсор мял снег не там,
 * куда указывал.
 */
export function terrainHeight(x: number, z: number): number {
  // Мелкий шум: фактура наста, одинаковая по всей равнине
  let height = 0
  for (const layer of CONFIG.relief.layers) {
    height += noise2D(x * layer.scale, z * layer.scale) * layer.height
  }

  /*
   * Рябь спокойнее в середине и сильнее у горизонта. Кривая гладкая,
   * без порогов: любое «если дальше такого-то расстояния» оставляет
   * на земле шов.
   */
  const halfSize = CONFIG.terrain.planeSize / 2
  const distance = Math.min(1, Math.hypot(x, z) / halfSize)
  const eased = distance * distance * (3 - 2 * distance)
  height *= CONFIG.relief.centerFlatness + eased * eased * CONFIG.relief.edgeGain

  /*
   * Крупные формы расставлены вручную. Воронка делается вычитанием
   * такого же колокола поменьше: остаётся кольцевой вал с углублением.
   */
  for (const dune of CONFIG.relief.dunes) {
    const dx = x - dune.x
    const dz = z - dune.z
    const distanceSquared = dx * dx + dz * dz

    height += dune.height * bell(distanceSquared, dune.radius)

    if (dune.crater > 0) {
      height -= dune.crater * bell(distanceSquared, dune.radius * 0.42)
    }
  }

  return height
}

/**
 * Куда смотрит курсор: точка на поверхности снега, а не на условной
 * плоскости под ней.
 *
 * Луч идёт вперёд шагами, пока не окажется под поверхностью, затем
 * место пересечения уточняется делением отрезка пополам. Считать
 * пересечение с настоящей геометрией земли нельзя: там полмиллиона
 * треугольников, и проверять их каждый кадр слишком дорого. А по
 * формуле высоты ответ получается за пару десятков вычислений.
 */
export function raycastTerrain(
  originX: number,
  originY: number,
  originZ: number,
  dirX: number,
  dirY: number,
  dirZ: number,
  result: { x: number; y: number; z: number }
): boolean {
  const STEP = 1.2
  const MAX_DISTANCE = 320

  let previous = 0
  let previousGap = originY - terrainHeight(originX, originZ)
  if (previousGap < 0) return false

  for (let travelled = STEP; travelled < MAX_DISTANCE; travelled += STEP) {
    const x = originX + dirX * travelled
    const y = originY + dirY * travelled
    const z = originZ + dirZ * travelled
    const gap = y - terrainHeight(x, z)

    if (gap <= 0) {
      // Уточняем место пересечения между последними двумя шагами
      let near = previous
      let far = travelled
      for (let i = 0; i < 12; i++) {
        const middle = (near + far) / 2
        const mx = originX + dirX * middle
        const my = originY + dirY * middle
        const mz = originZ + dirZ * middle
        if (my - terrainHeight(mx, mz) > 0) near = middle
        else far = middle
      }

      result.x = originX + dirX * far
      result.y = originY + dirY * far
      result.z = originZ + dirZ * far
      return true
    }

    previous = travelled
    previousGap = gap
  }

  return false
}
