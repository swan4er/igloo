import { CanvasTexture, NoColorSpace } from 'three'
import { CONFIG } from './config'

/**
 * Переводит координаты мира в пиксели карты снега.
 * Возвращает null, если точка вне деформируемой площадки —
 * иначе след «завернулся» бы на противоположный край.
 */
export function worldToCanvas(
  x: number,
  z: number,
  areaSize: number,
  resolution: number
): { x: number; y: number } | null {
  const u = (x + areaSize / 2) / areaSize
  const v = (z + areaSize / 2) / areaSize
  if (u < 0 || u > 1 || v < 0 || v > 1) return null
  return { x: u * resolution, y: v * resolution }
}

/**
 * Карта примятого снега: обычные двумерные холсты, которые читаются
 * материалом земли как карта рельефа и как карта затенения.
 */
export class SnowCanvas {
  /** Карта смещения: чёрное — целина, белое — примятый снег */
  readonly texture: CanvasTexture
  /** Карта затенения: белое — свет, чёрное — тень внутри следа */
  readonly aoTexture: CanvasTexture

  private readonly context: CanvasRenderingContext2D
  private readonly aoContext: CanvasRenderingContext2D
  private readonly resolution: number
  private readonly areaSize: number

  constructor(resolution: number, areaSize: number) {
    this.resolution = resolution
    this.areaSize = areaSize

    // Карта смещения начинается с чёрного: нетронутый снег
    const displacement = this.createCanvas('#000000')
    this.context = displacement.context
    this.texture = new CanvasTexture(displacement.canvas)

    // Карта затенения начинается с белого: нигде ничего не затенено
    const occlusion = this.createCanvas('#ffffff')
    this.aoContext = occlusion.context
    this.aoTexture = new CanvasTexture(occlusion.canvas)

    // Обе карты хранят числа, а не цвет
    this.texture.colorSpace = NoColorSpace
    this.aoTexture.colorSpace = NoColorSpace
  }

  private createCanvas(fill: string) {
    const canvas = document.createElement('canvas')
    canvas.width = this.resolution
    canvas.height = this.resolution

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Двумерный контекст недоступен')
    context.fillStyle = fill
    context.fillRect(0, 0, this.resolution, this.resolution)

    return { canvas, context }
  }

  /** Оставить мягкий отпечаток в точке мира */
  stamp(worldX: number, worldZ: number, radiusWorld: number): void {
    const point = worldToCanvas(worldX, worldZ, this.areaSize, this.resolution)
    if (!point) return

    const radius = (radiusWorld / this.areaSize) * this.resolution

    // В карту смещения добавляем светлое пятно — вершины просядут вниз
    this.paint(this.context, point, radius, '255,255,255', 0.55)
    // В карту затенения — тёмное: в углублении меньше света
    this.paint(this.aoContext, point, radius, '0,0,0', 0.5)

    this.texture.needsUpdate = true
    this.aoTexture.needsUpdate = true
  }

  private paint(
    context: CanvasRenderingContext2D,
    point: { x: number; y: number },
    radius: number,
    rgb: string,
    alpha: number
  ): void {
    const gradient = context.createRadialGradient(
      point.x,
      point.y,
      0,
      point.x,
      point.y,
      radius
    )
    gradient.addColorStop(0, `rgba(${rgb},${alpha})`)
    gradient.addColorStop(1, `rgba(${rgb},0)`)

    context.globalCompositeOperation = 'source-over'
    context.fillStyle = gradient
    context.beginPath()
    context.arc(point.x, point.y, radius, 0, Math.PI * 2)
    context.fill()
  }

  /** Следы затягиваются: одна карта темнеет, вторая светлеет */
  fade(): void {
    const amount = CONFIG.terrain.snowFade

    this.context.globalCompositeOperation = 'source-over'
    this.context.fillStyle = `rgba(0,0,0,${amount})`
    this.context.fillRect(0, 0, this.resolution, this.resolution)

    this.aoContext.globalCompositeOperation = 'source-over'
    this.aoContext.fillStyle = `rgba(255,255,255,${amount})`
    this.aoContext.fillRect(0, 0, this.resolution, this.resolution)

    this.texture.needsUpdate = true
    this.aoTexture.needsUpdate = true
  }

  dispose(): void {
    this.texture.dispose()
    this.aoTexture.dispose()
  }
}
