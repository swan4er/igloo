'use client'

import { useMemo, useState } from 'react'
import { CatmullRomCurve3, Vector3 } from 'three'
import { CONFIG } from '@/lib/config'
import { Slider } from './Slider'

/** Границы схемы в метрах: по глубине и по высоте */
const VIEW = { depth: 62, height: 22 }
const WIDTH = 620
const HEIGHT = 220

/** Кривые пролёта: те же точки и то же натяжение, что и в сцене */
function makeCurves() {
  return {
    path: new CatmullRomCurve3(
      CONFIG.camera.positions.map((p) => new Vector3(...p)),
      false,
      'catmullrom',
      0.5
    ),
    target: new CatmullRomCurve3(
      CONFIG.camera.targets.map((p) => new Vector3(...p)),
      false,
      'catmullrom',
      0.5
    ),
  }
}

const toScreen = (point: Vector3) => ({
  x: 30 + (point.z / VIEW.depth) * (WIDTH - 60),
  y: HEIGHT - 30 - (point.y / VIEW.height) * (HEIGHT - 60),
})

/**
 * Пролёт камеры, построенный той же кривой, что и в сцене.
 *
 * Точки, натяжение и способ интерполяции берутся из настроек как есть,
 * поэтому схема показывает настоящую траекторию, а не нарисованную от
 * руки. Вид сбоку: вправо уходит глубина, вверх — высота.
 */
function CameraPath({ progress }: { progress: number }) {
  const { path, target } = useMemo(() => makeCurves(), [])

  const line = useMemo(() => {
    const points = []
    for (let i = 0; i <= 60; i++) {
      const point = toScreen(path.getPointAt(i / 60))
      points.push(`${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    }
    return points.join(' ')
  }, [path])

  const at = Math.min(0.999999, progress)
  const camera = toScreen(path.getPointAt(at))
  const look = toScreen(target.getPointAt(at))
  const sphere = toScreen(new Vector3(0, CONFIG.sphere.hoverHeight, 0))
  const glitch = progress >= CONFIG.phases.glitchStart

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-auto w-full"
      aria-label={`Положение камеры на отметке ${progress.toFixed(2)}`}
      role="img"
    >
      {/* Линия земли с делениями через каждые десять метров */}
      <line
        x1="16"
        y1={HEIGHT - 30}
        x2={WIDTH - 16}
        y2={HEIGHT - 30}
        stroke="oklch(26% 0.022 250 / 0.25)"
      />
      {[10, 20, 30, 40, 50].map((metre) => {
        const x = toScreen(new Vector3(0, 0, metre)).x
        return (
          <g key={metre}>
            <line
              x1={x}
              y1={HEIGHT - 30}
              x2={x}
              y2={HEIGHT - 25}
              stroke="oklch(26% 0.022 250 / 0.3)"
            />
            <text
              x={x}
              y={HEIGHT - 12}
              textAnchor="middle"
              fontSize="9"
              letterSpacing="1"
              fill="oklch(50.5% 0.014 250)"
            >
              {metre}
            </text>
          </g>
        )
      })}
      <text
        x={WIDTH - 16}
        y="16"
        textAnchor="end"
        fontSize="9"
        letterSpacing="1.5"
        fill="oklch(50.5% 0.014 250)"
      >
        вид сбоку, метры
      </text>

      {/* Сфера стоит в начале координат */}
      <circle
        cx={sphere.x}
        cy={sphere.y}
        r="9"
        fill="none"
        stroke="oklch(26% 0.022 250 / 0.5)"
      />

      {/* Траектория целиком */}
      <polyline
        points={line}
        fill="none"
        stroke="oklch(26% 0.022 250 / 0.3)"
        strokeDasharray="3 4"
      />

      {/* Опорные точки: их всего четыре */}
      {CONFIG.camera.positions.map((position) => {
        const point = toScreen(new Vector3(...position))
        return (
          <circle
            key={position.join()}
            cx={point.x}
            cy={point.y}
            r="2"
            fill="oklch(26% 0.022 250 / 0.45)"
          />
        )
      })}

      {/* Куда камера смотрит в этот момент */}
      <line
        x1={camera.x}
        y1={camera.y}
        x2={look.x}
        y2={look.y}
        stroke={glitch ? 'oklch(46% 0.15 250)' : 'oklch(26% 0.022 250 / 0.45)'}
      />

      {/* Сама камера */}
      <rect
        x={camera.x - 5}
        y={camera.y - 5}
        width="10"
        height="10"
        fill="oklch(46% 0.15 250)"
      />
    </svg>
  )
}

export function HowScroll() {
  const [progress, setProgress] = useState(0.35)
  const { path, target } = useMemo(() => makeCurves(), [])

  const readout = useMemo(() => {
    const at = Math.min(0.999999, progress)
    const camera = path.getPointAt(at)
    const look = target.getPointAt(at)
    return {
      distance: camera.distanceTo(look).toFixed(1),
      height: camera.y.toFixed(1),
      phase:
        progress >= CONFIG.phases.landingStart
          ? 'страница'
          : progress >= CONFIG.phases.glitchStart
            ? 'глитч'
            : 'сцена',
    }
  }, [progress, path, target])

  return (
    <section className="border-t border-rule">
      <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
        <p className="text-[11px] uppercase tracking-[0.35em] text-muted">
          04 / переход
        </p>
        <h2 className="mt-8 max-w-[18ch] text-3xl leading-[1.15] tracking-tight text-ink sm:text-5xl">
          Всё живёт от одного числа
        </h2>

        <div className="mt-14 grid border border-rule lg:grid-cols-[1fr_15rem]">
          <div className="p-6 sm:p-8">
            <CameraPath progress={progress} />
            <div className="mt-6">
              <Slider
                label="прогресс"
                value={progress}
                min={0}
                max={1}
                step={0.01}
                format={(value) => value.toFixed(2)}
                onChange={setProgress}
              />
            </div>
          </div>

          <dl className="flex flex-col justify-center gap-7 border-t border-rule p-6 sm:p-8 lg:border-l lg:border-t-0">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.2em] text-muted">
                до сферы
              </dt>
              <dd className="mt-2 text-2xl tabular-nums text-ink">
                {readout.distance} м
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.2em] text-muted">
                высота камеры
              </dt>
              <dd className="mt-2 text-2xl tabular-nums text-ink">
                {readout.height} м
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.2em] text-muted">
                фаза
              </dt>
              <dd
                className={`mt-2 text-2xl ${readout.phase === 'сцена' ? 'text-ink' : 'text-accent'}`}
              >
                {readout.phase}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-16 grid gap-x-16 gap-y-8 lg:grid-cols-2">
          <div className="max-w-[54ch]">
            <p className="text-sm leading-[1.75] text-body">
              Высота блока со сценой — четыре экрана, а холст внутри прилипает
              к верху окна и никуда не едет. Прокрутка делится на эту высоту и
              превращается в число от нуля до единицы. Больше в сцене нет
              ничего, что зависело бы от страницы.
            </p>
            <p className="mt-6 text-sm leading-[1.75] text-body">
              Камера идёт не по прямой между точками, а по кривой
              Катмулла-Рома: она проходит ровно через заданные позиции, но
              скругляет углы между ними. Точек всего четыре, и отдельная такая
              же кривая ведёт цель, на которую камера смотрит. Поэтому взгляд
              не дёргается в момент, когда объект уходит из центра кадра.
            </p>
          </div>
          <div className="max-w-[54ch]">
            <p className="text-sm leading-[1.75] text-body">
              На отметке {CONFIG.phases.glitchStart} включается переход. Кадр
              читается четырнадцать раз со смещением к центру и складывается:
              получается смаз лучами, как при резком наезде. Одновременно снизу
              поднимается заливка, граница которой наклонена и изломана двумя
              слоями шума, поэтому ползёт она рваным краем, а не линейкой.
            </p>
            <p className="mt-6 text-sm leading-[1.75] text-body">
              Это единственный самописный шейдер во всём проекте. Всё
              остальное — готовые эффекты из библиотеки, собранные в цепочку.
            </p>
            <p className="mt-6 text-sm leading-[1.75] text-accent">
              Переход, который вы только что прошли, это одна переменная.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
