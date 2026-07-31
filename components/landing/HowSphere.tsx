import { buildSphereBlocks } from '@/lib/sphere-geometry'

/**
 * Схема раскладки рисуется теми же данными, что и сама сфера в сцене:
 * функция раскладки вызывается на сервере, её результат проецируется
 * сбоку. Если поменять настройки кладки, схема поедет вместе со сценой.
 * Иллюстрация не может разойтись с тем, что она иллюстрирует.
 */
function BrickDiagram() {
  const blocks = buildSphereBlocks()
  const scale = 46

  return (
    <svg
      viewBox="-180 -180 360 360"
      className="h-auto w-full max-w-[26rem]"
      aria-label="Схема раскладки: кирпичи, разложенные по кольцам сферы, с пропусками на местах окон"
      role="img"
    >
      <circle
        cx="0"
        cy="0"
        r={3 * scale}
        fill="none"
        stroke="oklch(72% 0.04 245 / 0.18)"
        strokeWidth="0.75"
      />
      {blocks.map((block) => {
        const [x, y, z] = block.position
        // Вид сбоку: глубина уходит в прозрачность, ближние кирпичи плотнее
        // Округляем: без этого сервер и браузер печатают дробь разной
        // длины, и React ругается на несовпадение разметки
        const depth = Number((((z / 3 + 1) / 2) * 0.5 + 0.06).toFixed(3))
        return (
          <rect
            key={`${block.ring}-${block.index}`}
            x={x * scale - (block.size[0] * scale) / 2}
            y={-y * scale - (block.size[1] * scale) / 2}
            width={block.size[0] * scale}
            height={block.size[1] * scale}
            rx={2}
            fill={`oklch(80% 0.05 245 / ${depth})`}
          />
        )
      })}
    </svg>
  )
}

export function HowSphere() {
  return (
    <section className="mx-auto grid max-w-6xl gap-x-16 gap-y-12 px-6 py-28 sm:py-40 lg:grid-cols-[1fr_auto] lg:items-center">
      <div className="max-w-[46ch]">
        <p className="text-[11px] uppercase tracking-[0.35em] text-slate-500">
          01 / кладка
        </p>
        <h2 className="mt-8 text-3xl leading-[1.15] tracking-tight text-slate-100 sm:text-5xl">
          Сфера собрана кодом
        </h2>
        <p className="mt-8 text-sm leading-[1.75] tracking-[0.01em] text-slate-400">
          Кирпичи раскладываются по кольцам. Чем шире кольцо, тем больше в нём
          кирпичей: их количество считается от длины окружности, поэтому размер
          блока остаётся примерно одинаковым и у полюса, и на экваторе. Каждый
          второй ряд сдвинут на полкирпича, чтобы швы не выстраивались в
          вертикальные линии.
        </p>
        <p className="mt-6 text-sm leading-[1.75] tracking-[0.01em] text-slate-400">
          Окна тоже не вырезаны. Это просто кирпичи, которые не поставили.
        </p>
        <p className="mt-10 border-t border-slate-100/10 pt-6 text-sm leading-[1.75] tracking-[0.01em] text-[oklch(78%_0.09_245)]">
          Ни одной готовой модели: форма здесь функция, а не файл.
        </p>
      </div>

      <div className="justify-self-start lg:justify-self-end">
        <BrickDiagram />
        <p className="mt-5 max-w-[26rem] text-[11px] leading-relaxed tracking-[0.15em] text-slate-600">
          Схема нарисована той же функцией, что раскладывает сферу в сцене
        </p>
      </div>
    </section>
  )
}
