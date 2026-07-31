'use client'

import { useEffect, useRef } from 'react'
import { CONFIG } from '@/lib/config'

/*
 * Цвета полотна.
 *
 * Свежий снег чуть светлее фона страницы: иначе поле сливается с ней и
 * читается не как поверхность, а как дыра в вёрстке. След — холодный
 * тёмный тон той же синевы, что и весь текст.
 */
const SNOW = '#f2f4f7'
const FADE = 'rgba(242,244,247,0.028)'
const TRAIL = '53,69,94'

/**
 * Живой пример того самого приёма: под курсором остаётся след, всё
 * полотно каждый кадр чуть выцветает. Под полотном идёт разрез: та же
 * картинка, прочитанная как высота, — ровно то, что делает со снегом
 * движок.
 *
 * Цвета здесь обратные тем, что в сцене: страница светлая, и след
 * читается тёмным, а не светлым. Движку это безразлично — он смотрит
 * на разницу яркости, а не на её направление.
 *
 * Секция не рассказывает про приём, а даёт его потрогать. Код внутри
 * ровно тот же, что и в сцене, только без трёхмерной части.
 */
function SnowTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const profileRef = useRef<HTMLCanvasElement>(null)
  const pointer = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const profile = profileRef.current
    if (!canvas || !profile) return

    const context = canvas.getContext('2d', { willReadFrequently: true })
    const profileContext = profile.getContext('2d')
    if (!context || !profileContext) return

    /*
     * Размеры холстов запоминаются, а не спрашиваются каждый кадр.
     *
     * Запрос геометрии элемента заставляет браузер пересчитать всю
     * вёрстку страницы прямо сейчас. Раз в кадр, на странице с
     * прилипшей сценой, это стоило сотен миллисекунд в момент
     * прокрутки к лендингу.
     */
    let width = 0
    let height = 0
    let profileWidth = 0
    let profileHeight = 0
    let ratio = 1

    const resize = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 2)

      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.fillStyle = SNOW
      context.fillRect(0, 0, width, height)

      const profileRect = profile.getBoundingClientRect()
      profileWidth = profileRect.width
      profileHeight = profileRect.height
      profile.width = Math.floor(profileWidth * ratio)
      profile.height = Math.floor(profileHeight * ratio)
      profileContext.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    /*
     * Пока секция за пределами экрана, полотно не рисуется вовсе.
     *
     * Иначе оно крутится с первой секунды загрузки и отбирает кадры у
     * трёхмерной сцены, которая в этот момент занимает весь экран.
     */
    let visible = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) resize()
      },
      { rootMargin: '100px' }
    )
    observer.observe(canvas)

    /*
     * Разрез строится по одной строке пикселей из середины полотна:
     * яркость каждой точки превращается в глубину.
     *
     * Читать картинку обратно дорого, поэтому строка снимается через
     * каждые четыре кадра. На глаз разрез всё равно успевает за
     * курсором — он показывает форму, а не мгновенное значение.
     */
    const SAMPLES = 120
    const PROFILE_EVERY = 4
    let counter = 0

    const drawProfile = () => {
      const row = Math.floor(canvas.height / 2)
      const line = context.getImageData(0, row, canvas.width, 1).data

      profileContext.clearRect(0, 0, profileWidth, profileHeight)
      profileContext.beginPath()

      for (let i = 0; i < SAMPLES; i++) {
        const x = Math.floor((i / (SAMPLES - 1)) * (canvas.width - 1))
        // Насколько точка темнее целины: 0 — нетронутый снег, 1 — дно следа
        const depth = Math.min(1, (1 - line[x * 4] / 255) * 5)
        const px = (i / (SAMPLES - 1)) * profileWidth
        const py = 3 + depth * (profileHeight - 6)
        if (i === 0) profileContext.moveTo(px, py)
        else profileContext.lineTo(px, py)
      }

      profileContext.strokeStyle = 'oklch(46% 0.15 250)'
      profileContext.lineWidth = 1.25
      profileContext.stroke()
    }

    let frame = requestAnimationFrame(function tick() {
      if (!visible) {
        frame = requestAnimationFrame(tick)
        return
      }

      // Полотно медленно выцветает: так следы затягиваются сами собой
      context.globalCompositeOperation = 'source-over'
      context.fillStyle = FADE
      context.fillRect(0, 0, width, height)

      const point = pointer.current
      if (point) {
        const radius = 42
        const gradient = context.createRadialGradient(
          point.x,
          point.y,
          0,
          point.x,
          point.y,
          radius
        )
        gradient.addColorStop(0, `rgba(${TRAIL},0.22)`)
        gradient.addColorStop(1, `rgba(${TRAIL},0)`)
        context.fillStyle = gradient
        context.beginPath()
        context.arc(point.x, point.y, radius, 0, Math.PI * 2)
        context.fill()
      }

      counter += 1
      if (counter % PROFILE_EVERY === 0) drawProfile()

      frame = requestAnimationFrame(tick)
    })

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  const track = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    pointer.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }

  return (
    <div className="border border-rule">
      <div className="relative">
        <canvas
          ref={canvasRef}
          onPointerMove={track}
          onPointerLeave={() => {
            pointer.current = null
          }}
          className="block h-[220px] w-full touch-none sm:h-[300px]"
          aria-label="Полотно, на котором курсор оставляет затухающий след"
          role="img"
        />
        <p className="pointer-events-none absolute bottom-4 left-4 text-[11px] uppercase tracking-[0.25em] text-muted">
          проведите курсором
        </p>
        {/* Линия, по которой снимается разрез: ровно середина полотна */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-accent/30" />
      </div>

      <div className="flex items-center gap-6 border-t border-rule px-4 py-3">
        <p className="w-28 shrink-0 text-[11px] uppercase leading-tight tracking-[0.2em] text-muted">
          разрез по линии
        </p>
        <canvas
          ref={profileRef}
          className="block h-[44px] flex-1"
          aria-label="Профиль высоты: чем темнее след, тем глубже проседает снег"
          role="img"
        />
      </div>
    </div>
  )
}

/** Путь картинки до геометрии: три шага, а не три одинаковых карточки */
const PIPELINE = [
  {
    step: 'холст',
    text: 'Под курсором рисуется пятно, всё полотно каждый кадр заливается почти прозрачной краской фона. Так след затягивается сам собой, без таймеров и списка точек.',
  },
  {
    step: 'карта высоты',
    text: 'Готовая картинка отдаётся материалу земли как карта смещения. Материал читает яркость пикселя и двигает вершину вдоль нормали ровно на эту величину.',
  },
  {
    step: 'геометрия',
    text: 'Двигаются настоящие вершины: у земли их сто сорок восемь тысяч. Ямка под курсором — честная вмятина в поверхности, а не подрисованная тень.',
  },
]

/** Цифры, которыми задан приём */
const NUMBERS = [
  {
    value: `${CONFIG.terrain.snowResolution} × ${CONFIG.terrain.snowResolution}`,
    label: 'карта следов, пикселей',
  },
  {
    value: `${CONFIG.terrain.brushRadius} м`,
    label: 'радиус кисти под курсором',
  },
  {
    value: `${(CONFIG.terrain.snowFade * 100).toFixed(1).replace('.', ',')} %`,
    label: 'затягивается за кадр',
  },
  {
    value: `1 из ${CONFIG.terrain.snowUpdateEvery}`,
    label: 'кадров уходит в видеопамять',
  },
]

export function HowSnow() {
  return (
    <section className="border-t border-rule">
      <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.35em] text-muted">
              02 / снег
            </p>
            <h2 className="mt-8 max-w-[20ch] text-3xl leading-[1.15] tracking-tight text-ink sm:text-5xl">
              Снег помнит курсор
            </h2>
          </div>
          <p className="max-w-[34ch] text-sm leading-[1.75] text-body">
            Обычный двумерный холст, тот же, на котором в браузере рисуют
            графики. Ни одного шейдера здесь нет.
          </p>
        </div>

        <div className="mt-12">
          <SnowTrail />
        </div>

        {/* Путь картинки до геометрии: поток слева направо, а не карточки */}
        <ol className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-3">
          {PIPELINE.map((item, index) => (
            <li
              key={item.step}
              className="relative sm:not-first:border-l sm:not-first:border-rule sm:not-first:pl-10"
            >
              {/* Стрелка на стыке шагов: видна только там, где есть соседи */}
              {index > 0 && (
                <span
                  aria-hidden
                  className="absolute -left-[7px] top-2 hidden text-[11px] leading-none text-accent sm:block"
                >
                  ›
                </span>
              )}
              <p className="text-[11px] uppercase tracking-[0.25em] text-muted">
                {index + 1} / {item.step}
              </p>
              <p className="mt-4 max-w-[42ch] text-sm leading-[1.7] text-body">
                {item.text}
              </p>
            </li>
          ))}
        </ol>

        <dl className="mt-12 grid gap-x-12 gap-y-6 border-t border-rule pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {NUMBERS.map((item) => (
            <div key={item.label}>
              <dt className="text-lg tabular-nums text-ink">{item.value}</dt>
              <dd className="mt-1 text-[11px] leading-relaxed tracking-[0.1em] text-faint">
                {item.label}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 grid gap-x-16 gap-y-8 lg:grid-cols-2">
          <p className="max-w-[54ch] text-sm leading-[1.75] text-body">
            Отдельная задача — понять, куда именно смотрит курсор. Спрашивать
            это у самой земли нельзя: под ней двести девяносто пять тысяч
            треугольников, и перебирать их каждый кадр слишком дорого. Вместо
            этого луч из камеры идёт вперёд шагами чуть больше метра и на
            каждом шаге сравнивает свою высоту с высотой снега под собой.
          </p>
          <div className="max-w-[54ch]">
            <p className="text-sm leading-[1.75] text-body">
              Как только луч оказался ниже поверхности, отрезок между двумя
              последними шагами двенадцать раз делится пополам. Выходит около
              сорока вычислений функции высоты вместо трёхсот тысяч проверок
              пересечения. Та же функция строит и саму землю, и туман над ней,
              поэтому разойтись с поверхностью она не может по построению.
            </p>
            <p className="mt-6 text-sm leading-[1.75] text-accent">
              Самый эффектный элемент сцены сделан инструментом, который знает
              любой фронтендер.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
