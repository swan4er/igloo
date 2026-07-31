import { describe, it, expect } from 'vitest'
import { worldToCanvas } from './snow-canvas'

const AREA = 60
const RES = 512

describe('worldToCanvas', () => {
  it('центр области попадает в центр канваса', () => {
    expect(worldToCanvas(0, 0, AREA, RES)).toEqual({ x: 256, y: 256 })
  })

  it('углы области попадают в углы канваса', () => {
    expect(worldToCanvas(-30, -30, AREA, RES)).toEqual({ x: 0, y: 0 })
    expect(worldToCanvas(30, 30, AREA, RES)).toEqual({ x: 512, y: 512 })
  })

  it('точки за пределами области отбрасываются, а не заворачиваются', () => {
    expect(worldToCanvas(31, 0, AREA, RES)).toBeNull()
    expect(worldToCanvas(0, -30.5, AREA, RES)).toBeNull()
    expect(worldToCanvas(1000, 1000, AREA, RES)).toBeNull()
  })

  it('масштаб линеен', () => {
    expect(worldToCanvas(15, 0, AREA, RES)).toEqual({ x: 384, y: 256 })
  })

  it('учитывает другое разрешение', () => {
    expect(worldToCanvas(0, 0, AREA, 256)).toEqual({ x: 128, y: 128 })
  })
})
