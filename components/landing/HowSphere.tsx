'use client'

import { useMemo, useState } from 'react'
import { buildSphereBlocks } from '@/lib/sphere-geometry'
import { CONFIG } from '@/lib/config'
import { Slider } from './Slider'

/**
 * Схема раскладки рисуется теми же данными, что и сама сфера в сцене:
 * функция раскладки вызывается прямо здесь, её результат проецируется
 * сбоку. Ползунки дёргают ту же самую функцию, поэтому схема не может
 * разойтись с тем, что она иллюстрирует.
 */
function BrickDiagram({ rings, bond }: { rings: number; bond: boolean }) {
  const blocks = useMemo(() => buildSphereBlocks({ rings, bond }), [rings, bond])
  const scale = 46

  return (
    <svg
      viewBox="-180 -180 360 360"
      className="h-auto w-full"
      aria-label={`Схема раскладки: ${blocks.length} кирпичей по ${rings} кольцам`}
      role="img"
    >
      <circle
        cx="0"
        cy="0"
        r={CONFIG.sphere.radius * scale}
        fill="none"
        stroke="oklch(30% 0.02 250 / 0.22)"
        strokeWidth="0.75"
      />
      {blocks.map((block) => {
        const [x, y, z] = block.position
        // Вид сбоку: глубина уходит в прозрачность, ближние кирпичи плотнее
        const depth = Number(
          (((z / CONFIG.sphere.radius + 1) / 2) * 0.5 + 0.06).toFixed(3)
        )
        return (
          <rect
            key={`${block.ring}-${block.index}`}
            x={x * scale - (block.size[0] * scale) / 2}
            y={-y * scale - (block.size[1] * scale) / 2}
            width={block.size[0] * scale}
            height={block.size[1] * scale}
            rx={2}
            fill={`oklch(34% 0.035 250 / ${depth})`}
          />
        )
      })}
    </svg>
  )
}

export function HowSphere() {
  const [rings, setRings] = useState(CONFIG.sphere.rings)
  const [bond, setBond] = useState(true)

  const stats = useMemo(() => {
    const blocks = buildSphereBlocks({ rings, bond })
    const perRing = new Map<number, number>()
    for (const block of blocks) {
      perRing.set(block.ring, (perRing.get(block.ring) ?? 0) + 1)
    }
    return {
      total: blocks.length,
      counts: [...perRing.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([, count]) => count),
    }
  }, [rings, bond])

  return (
    /*
     * Верхний отступ меньше нижнего: секция выезжает снизу поверх сцены,
     * и лишний воздух сверху только оттягивает появление текста.
     */
    <section className="mx-auto max-w-6xl px-6 pb-24 pt-14 sm:pb-32 sm:pt-16">
      <p className="text-[11px] uppercase tracking-[0.35em] text-muted">
        01 / кладка
      </p>

      <div className="mt-8 grid gap-x-16 gap-y-14 lg:grid-cols-[1fr_24rem] lg:items-start">
        <div>
          <h2 className="max-w-[18ch] text-3xl leading-[1.15] tracking-tight text-ink sm:text-5xl">
            Сфера собрана кодом
          </h2>

          <p className="mt-8 max-w-[54ch] text-sm leading-[1.75] text-body">
            Кольца режутся по широте с одинаковым шагом. Сколько кирпичей
            встанет в кольцо, считается из длины его окружности, делённой на
            высоту кольца. После сокращения остаётся одна строка:
          </p>

          <p className="mt-6 border-y border-rule py-4 text-sm tracking-[0.04em] text-ink">
            count = round(2 · rings · sin θ)
          </p>

          <p className="mt-6 max-w-[54ch] text-sm leading-[1.75] text-body">
            θ здесь широта середины кольца. У полюса синус мал и кирпичей
            выходит девять, на экваторе он равен единице и их двадцать
            четыре. Ширина кирпича при этом почти не меняется: ради этого всё
            и затевалось, иначе у полюсов получилась бы мозаика из осколков.
          </p>

          <p className="mt-6 max-w-[54ch] text-sm leading-[1.75] text-body">
            Каждый второй ряд сдвинут на полкирпича, то есть на π / count.
            Выключите перевязку на схеме: швы тут же выстроятся в сплошные
            меридианы, и кладка станет похожа на дольки арбуза. В рядах с
            окнами сдвиг, наоборот, отключён принудительно, иначе верхняя
            пара кирпичей окна съезжает относительно нижней и проём выходит
            лесенкой.
          </p>

          <p className="mt-6 max-w-[54ch] text-sm leading-[1.75] text-body">
            Разворот кирпича задан полным базисом из трёх осей: нормаль
            наружу, касательная вдоль кольца, третья ось — их векторное
            произведение. Поворот «из вектора в вектор», которым это делают
            по привычке, оставляет вращение вокруг нормали незакреплённым:
            сфера собирается, но кирпичи стоят пьяно.
          </p>

          <p className="mt-10 max-w-[54ch] border-t border-rule pt-6 text-sm leading-[1.75] text-accent">
            Ни одной готовой модели: форма здесь функция, а не файл.
          </p>
        </div>

        <div className="lg:sticky lg:top-16">
          <BrickDiagram rings={rings} bond={bond} />

          <div className="mt-8 flex flex-col gap-5">
            <Slider
              label="колец"
              value={rings}
              min={5}
              max={20}
              onChange={setRings}
            />
            <div className="flex items-center gap-4">
              <span className="w-20 shrink-0 text-[11px] uppercase tracking-[0.2em] text-muted">
                перевязка
              </span>
              <button
                type="button"
                onClick={() => setBond((current) => !current)}
                aria-pressed={bond}
                className="flex-1 border border-rule px-3 py-2 text-left text-sm text-ink transition-colors hover:border-accent"
              >
                {bond ? 'со сдвигом' : 'ряд в ряд'}
              </button>
            </div>
          </div>

          <dl className="mt-8 border-t border-rule pt-4 text-[11px] tracking-[0.1em] text-faint">
            <div className="flex justify-between gap-4 py-1">
              <dt>кирпичей</dt>
              <dd className="tabular-nums text-ink">{stats.total}</dd>
            </div>
            <div className="flex justify-between gap-4 py-1">
              <dt>по кольцам</dt>
              <dd className="text-right tabular-nums text-ink">
                {stats.counts.join(' · ')}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
