'use client'

import { useState } from 'react'
import { CONFIG } from '@/lib/config'
import { Slider } from './Slider'

/**
 * Ребро с настраиваемой фаской.
 *
 * Фигура тёмная, хотя страница светлая: весь смысл в яркой полосе на
 * скруглении, а светлая полоса читается только на тёмном теле.
 *
 * Блик собран градиентом, ширина которого равна ширине фаски. Это то
 * же, что происходит в сцене: на остром ребре нормаль перескакивает с
 * грани на грань мгновенно и отражение обрывается, а на скруглении она
 * поворачивается плавно, и та же подсветка размазывается в полосу.
 */
function BevelDemo({ bevel }: { bevel: number }) {
  // Половина ширины блика в долях ширины фигуры
  const half = Math.max(0.004, bevel * 0.5)
  const light = 42 + bevel * 108

  return (
    <svg
      viewBox="0 0 200 130"
      className="h-auto w-full"
      aria-label={`Ребро со скруглением ${bevel.toFixed(2)}: чем больше фаска, тем шире блик`}
      role="img"
    >
      <defs>
        <linearGradient id="bevel-face" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="oklch(34% 0.022 250)" />
          <stop
            offset={Math.max(0, 0.5 - half).toFixed(3)}
            stopColor="oklch(38% 0.024 250)"
          />
          <stop offset="0.5" stopColor={`oklch(${light}% 0.03 250)`} />
          <stop
            offset={Math.min(1, 0.5 + half).toFixed(3)}
            stopColor="oklch(52% 0.028 250)"
          />
          <stop offset="1" stopColor="oklch(44% 0.024 250)" />
        </linearGradient>
      </defs>
      <rect
        x="14"
        y="10"
        width="172"
        height="110"
        rx={bevel * 74}
        fill="url(#bevel-face)"
      />
    </svg>
  )
}

/** Слои, из которых складывается ощущение дорогой картинки */
const LAYERS = [
  {
    title: 'Контурное свечение',
    value: `sheen ${CONFIG.material.sheen}`,
    text: 'Края, повёрнутые от зрителя, светлее середины. Это встроенное свойство физического материала, придуманное для ткани: у бархата так ведёт себя ворс. Ни одной строки шейдера, одно число в настройках.',
  },
  {
    title: 'Источник внутри',
    value: `${CONFIG.coreLight.intensity} · ${CONFIG.coreLight.distance} м`,
    text: 'Точечный свет стоит в центре сферы и гаснет к восемнадцати метрам. Наружу он выходит через зазоры между кирпичами, поэтому нижние грани оказываются ярче верхних. Снаружи так не бывает, и глаз сразу считывает, что внутри что-то есть.',
  },
  {
    title: 'Ядро ярче белого',
    value: `× ${CONFIG.coreLight.coreBrightness}`,
    text: `Шарик радиусом ${CONFIG.coreLight.coreRadius} м светится цветом, умноженным на ${CONFIG.coreLight.coreBrightness}. Значение выше единицы обязательно: в ореол собирается только то, что ярче порога, а обычный белый до него не дотягивает.`,
  },
  {
    title: 'Порог свечения',
    value: `${CONFIG.effects.bloomThreshold}`,
    text: 'Светиться начинает только то, что ярче девяноста двух процентов яркости. Порог держится высоким намеренно: снег и сам почти белый, и стоит его опустить, как в ореол уходит весь кадр и картинка превращается в молоко.',
  },
  {
    title: 'Приглушённый снег',
    value: CONFIG.terrain.color,
    text: 'Земля отражает заметно меньше настоящего снега. Иначе свет изнутри сферы выбивает её в чистый белый, и кратер под объектом пропадает вместе со всем остальным рельефом.',
  },
]

export function HowLight() {
  const [bevel, setBevel] = useState(CONFIG.sphere.bevel)

  return (
    <section className="border-t border-rule bg-surface-lift">
      <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
        <p className="text-[11px] uppercase tracking-[0.35em] text-muted">
          03 / свет
        </p>

        <div className="mt-8 grid gap-x-16 gap-y-12 lg:grid-cols-[19rem_1fr] lg:items-start">
          <div className="lg:sticky lg:top-16">
            <BevelDemo bevel={bevel} />
            <div className="mt-6">
              <Slider
                label="фаска"
                value={bevel}
                min={0}
                max={0.5}
                step={0.01}
                format={(value) => value.toFixed(2)}
                onChange={setBevel}
              />
            </div>
            <p className="mt-6 max-w-[38ch] text-[11px] leading-relaxed tracking-[0.1em] text-faint">
              Сведите фаску к нулю: блик схлопнется в линию перепада, и объект
              станет читаться пластиковым. В сцене это число стоит на{' '}
              {CONFIG.sphere.bevel} от толщины кирпича.
            </p>
          </div>

          <div>
            <h2 className="max-w-[16ch] text-balance text-3xl leading-[1.15] tracking-tight text-ink sm:text-5xl">
              Дорого выглядит свет, а не материал
            </h2>

            <p className="mt-8 max-w-[58ch] text-sm leading-[1.75] text-body">
              Прозрачного стекла в сцене нет вообще: сквозь лёд ничего не
              видно, преломление не считается. Всё впечатление собрано из пяти
              настроек, и ни одна из них не про материал как таковой.
            </p>

            <dl className="mt-10 divide-y divide-rule border-y border-rule">
              {LAYERS.map((layer) => (
                <div key={layer.title} className="py-5">
                  <div className="flex items-baseline justify-between gap-6">
                    <dt className="text-sm tracking-[0.02em] text-ink">
                      {layer.title}
                    </dt>
                    <span className="shrink-0 text-[11px] tabular-nums tracking-[0.1em] text-accent">
                      {layer.value}
                    </span>
                  </div>
                  <dd className="mt-3 max-w-[62ch] text-sm leading-[1.7] text-body">
                    {layer.text}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="mt-14 grid gap-x-16 gap-y-6 lg:grid-cols-[19rem_1fr]">
          <p className="text-[11px] uppercase tracking-[0.25em] text-muted">
            что не сработало
          </p>
          <div>
            <p className="max-w-[62ch] text-sm leading-[1.75] text-body">
              Свет изнутри пересвечивал снег, и напрашивалось очевидное:
              развести источник и землю по слоям, чтобы свет доставал кирпичи,
              но не поверхность. В three.js так нельзя. Слой источника
              сверяется со слоями камеры, а не со слоями объектов, которые он
              освещает. Свет, положенный на слой, невидимый камере, выключается
              целиком, и сфера остаётся тёмной.
            </p>
            <p className="mt-6 max-w-[62ch] text-sm leading-[1.75] text-accent">
              Пересвет лечится не слоями, а отражаемостью самой земли.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
