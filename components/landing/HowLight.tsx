/*
 * Ребро без фаски и с фаской: разница в том, как ложится блик.
 *
 * Обе фигуры тёмные, хотя страница светлая. Иначе показывать нечего:
 * весь смысл в яркой полосе на скруглении, а светлая полоса читается
 * только на тёмном теле.
 */
function EdgeComparison() {
  return (
    <svg
      viewBox="0 0 220 96"
      className="h-auto w-full max-w-[13rem]"
      aria-label="Сравнение: у острого ребра блик обрывается, у скруглённого собирается в полосу"
      role="img"
    >
      <defs>
        <linearGradient id="sharp" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.49" stopColor="oklch(36% 0.022 250)" />
          <stop offset="0.51" stopColor="oklch(54% 0.028 250)" />
        </linearGradient>
        <linearGradient id="beveled" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.36" stopColor="oklch(36% 0.022 250)" />
          <stop offset="0.5" stopColor="oklch(93% 0.035 250)" />
          <stop offset="0.64" stopColor="oklch(54% 0.028 250)" />
        </linearGradient>
      </defs>
      <rect x="4" y="12" width="88" height="72" fill="url(#sharp)" />
      <rect x="120" y="12" width="88" height="72" rx="14" fill="url(#beveled)" />
    </svg>
  )
}

const LAYERS = [
  {
    title: 'Скруглённые рёбра',
    text: 'На фаске свет собирается в яркую полосу. У острого ребра переход обрывается, и объект читается как пластиковый.',
  },
  {
    title: 'Источник внутри',
    text: 'Свет стоит в центре сферы и выходит наружу через щели и окна. Нижние грани оказываются ярче верхних, а не наоборот.',
  },
  {
    title: 'Свечение по контуру',
    text: 'Края, повёрнутые от зрителя, светятся сильнее центра. Это физика отражения на скользящих углах, а не подрисовка.',
  },
  {
    title: 'Ореол и размытие',
    text: 'Пересвеченные места растекаются свечением за пределы объекта, дальний план уходит в расфокус. Так снимает оптика.',
  },
]

export function HowLight() {
  return (
    <section className="border-t border-rule bg-surface-lift">
      <div className="mx-auto max-w-6xl px-6 py-28 sm:py-40">
        <div className="flex flex-col gap-14 sm:flex-row sm:items-end sm:justify-between">
          {/* min-w-0 обязателен: без него flex-элемент сжимается по
              самому длинному слову и заголовок рассыпается в лесенку */}
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-[0.35em] text-muted">
              03 / свет
            </p>
            <h2 className="mt-8 max-w-[16ch] text-balance text-3xl leading-[1.15] tracking-tight text-ink sm:text-5xl">
              Дорого выглядит свет, а не материал
            </h2>
          </div>
          <div className="shrink-0">
            <EdgeComparison />
            <p className="mt-4 max-w-[13rem] text-[11px] leading-relaxed tracking-[0.15em] text-faint">
              Слева острое ребро, справа фаска
            </p>
          </div>
        </div>

        <dl className="mt-16 divide-y divide-rule border-y border-rule">
          {LAYERS.map((layer) => (
            <div
              key={layer.title}
              className="grid gap-2 py-6 sm:grid-cols-[16rem_1fr] sm:gap-12"
            >
              <dt className="text-sm tracking-[0.02em] text-ink">
                {layer.title}
              </dt>
              <dd className="max-w-[62ch] text-sm leading-[1.75] tracking-[0.01em] text-body">
                {layer.text}
              </dd>
            </div>
          ))}
        </dl>

        <p className="mt-12 max-w-[52ch] text-sm leading-[1.75] tracking-[0.01em] text-accent">
          Прозрачного стекла здесь нет вообще: сквозь лёд ничего не видно.
          Ощущение дороговизны создают освещение и оптика.
        </p>
      </div>
    </section>
  )
}
