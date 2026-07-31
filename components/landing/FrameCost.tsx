/**
 * Секция про цену кадра.
 *
 * Числа здесь настоящие: они сняты на этой самой сцене в собранной
 * версии, а не выдуманы для красоты. Полосы нарисованы пропорционально
 * миллисекундам, поэтому пропорции видно раньше, чем прочитаны цифры.
 */

/** Бюджет кадра при шестидесяти кадрах в секунду */
const BUDGET = 16.7

const COSTS = [
  {
    name: 'Разъезд цветовых каналов и зерно',
    ms: 8.1,
    note: 'Оба эффекта идут одним проходом. Дорога не сила разъезда, а сам проход по всем пикселям кадра',
  },
  {
    name: 'Свечение',
    ms: 7.2,
    note: 'Считается в половинном разрешении. Снижение до четверти дало 0,7 мс: дорого не размытие, а сборка результата поверх кадра',
  },
  {
    name: 'Шейдер перехода',
    ms: 4.9,
    note: 'Висит в цепочке всю прокрутку, хотя работает только в конце. Убрать его на время нельзя: библиотека не переживает пересборку цепочки на ходу',
  },
  {
    name: 'Сама сцена целиком',
    ms: 16.7,
    note: 'Снег, сфера, три тысячи снежинок, тени, туман. Упирается в частоту экрана, то есть на деле быстрее',
  },
]

const DENSITY = [
  { scale: '1.5', pixels: '4,5 Мп', fps: 33 },
  { scale: '1.25', pixels: '3,1 Мп', fps: 45 },
  { scale: '1.0', pixels: '2,0 Мп', fps: 60 },
]

export function FrameCost() {
  const max = Math.max(...COSTS.map((cost) => cost.ms))

  return (
    <section className="border-t border-rule">
      <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div>
            <p className="text-[11px] uppercase tracking-[0.35em] text-muted">
              05 / цена
            </p>
            <h2 className="mt-8 max-w-[16ch] text-3xl leading-[1.15] tracking-tight text-ink sm:text-5xl">
              Кадр стоит 16,7 миллисекунды
            </h2>
          </div>
          <p className="max-w-[48ch] text-sm leading-[1.75] text-body">
            Столько отпущено на всё при шестидесяти кадрах в секунду. Не
            уложился — зритель видит рывок. Ниже честный разбор, куда этот
            бюджет уходит: замеры сняты на этой сцене в собранной версии, на
            ноутбуке с M4, при кадре в четыре с половиной мегапикселя.
          </p>
        </div>

        <ul className="mt-16 divide-y divide-rule border-y border-rule">
          {COSTS.map((cost) => (
            <li key={cost.name} className="py-5">
              <div className="grid gap-x-10 gap-y-4 sm:grid-cols-[1fr_auto] sm:items-baseline">
                <p className="text-sm text-ink">{cost.name}</p>
                <p className="text-sm tabular-nums text-ink sm:text-right">
                  {cost.ms.toString().replace('.', ',')} мс
                </p>
              </div>

              {/* Полоса длиной по времени, с отметкой всего бюджета кадра */}
              <div className="relative mt-3 h-1.5 w-full bg-ink/8">
                <div
                  className={cost.ms >= BUDGET ? 'h-full bg-ink/30' : 'h-full bg-accent'}
                  style={{ width: `${(cost.ms / max) * 100}%` }}
                />
              </div>

              <p className="mt-3 max-w-[62ch] text-[11px] leading-relaxed tracking-[0.05em] text-faint">
                {cost.note}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-16 grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1fr]">
          <div className="max-w-[54ch]">
            <p className="text-sm leading-[1.75] text-body">
              Складывать эти числа бессмысленно: эффекты идут по одному кадру,
              и отключение одного не освобождает время другого целиком. Важна
              не сумма, а порядок: сама сцена бесплатна, а весь перерасход
              делают полноэкранные эффекты, которым безразлично, что в кадре.
            </p>
            <p className="mt-6 text-sm leading-[1.75] text-body">
              Отсюда единственный рычаг, который работает всегда, — количество
              пикселей. На экране с удвоенной плотностью картинка рисуется
              крупнее, чем показывается, и каждый эффект платит за это дважды.
            </p>
          </div>

          <div>
            <table className="w-full text-sm">
              <caption className="mb-4 text-left text-[11px] uppercase tracking-[0.2em] text-muted">
                плотность пикселей
              </caption>
              <tbody className="divide-y divide-rule border-y border-rule">
                {DENSITY.map((row) => (
                  <tr key={row.scale}>
                    <td className="py-4 tabular-nums text-ink">×{row.scale}</td>
                    <td className="py-4 tabular-nums text-body">
                      {row.pixels}
                    </td>
                    <td
                      className={`py-4 text-right tabular-nums ${row.fps >= 60 ? 'text-accent' : 'text-body'}`}
                    >
                      {row.fps} кадров
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-6 max-w-[48ch] text-[11px] leading-relaxed tracking-[0.05em] text-faint">
              Ещё одна ловушка: сервер разработки вдвое медленнее собранной
              версии. Сорок два миллисекунды против двадцати трёх на одном и
              том же кадре. Судить о плавности по нему нельзя.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
