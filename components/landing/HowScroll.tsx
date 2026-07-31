import { CONFIG } from '@/lib/config'

const MARKS = [
  { at: 0, label: '0', note: 'сфера крупно' },
  { at: 0.5, label: '0.5', note: 'камера отходит' },
  { at: CONFIG.phases.glitchStart, label: '0.92', note: 'глитч' },
  { at: 1, label: '1', note: 'страница' },
]

export function HowScroll() {
  return (
    <section className="border-t border-rule">
      <div className="mx-auto max-w-6xl px-6 py-28 sm:py-40">
        <p className="text-[11px] uppercase tracking-[0.35em] text-muted">
          04 / переход
        </p>
        <h2 className="mt-8 max-w-[18ch] text-3xl leading-[1.15] tracking-tight text-ink sm:text-5xl">
          Всё живёт от одного числа
        </h2>

        {/* Шкала того самого числа: от нуля до единицы, с отметками фаз */}
        <div className="mt-20">
          {/* Линия плотнее обычных разделителей: это не граница блока, а сам предмет разговора */}
          <div className="relative h-px w-full bg-ink/25">
            {MARKS.map((mark) => (
              <div
                key={mark.label}
                className="absolute top-0"
                style={{
                  left: `${mark.at * 100}%`,
                  // Крайние отметки прижимаются к концам шкалы, иначе
                  // ноль и единица вылезают за поля страницы
                  transform:
                    mark.at === 0
                      ? 'none'
                      : mark.at === 1
                        ? 'translateX(-100%)'
                        : 'translateX(-50%)',
                }}
              >
                <div
                  className={
                    mark.at >= CONFIG.phases.glitchStart
                      ? 'h-4 w-px bg-accent'
                      : 'h-4 w-px bg-muted/60'
                  }
                />
                <div className="mt-4 whitespace-nowrap text-[11px] tracking-[0.15em] text-muted">
                  {mark.label}
                </div>
                {/* На узком экране отметки 0.92 и 1 стоят вплотную,
                    и подписи наезжают друг на друга. Там оставляем
                    только числа */}
                <div className="mt-1 hidden whitespace-nowrap text-[11px] tracking-[0.1em] text-faint sm:block">
                  {mark.note}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-32 grid gap-x-16 gap-y-8 sm:grid-cols-2">
          <p className="max-w-[46ch] text-sm leading-[1.75] tracking-[0.01em] text-body">
            Страница прокручивается как обычно, но холст со сценой прилипает к
            верху окна и визуально стоит на месте. Двигается только камера
            внутри трёхмерного пространства.
          </p>
          <div className="max-w-[46ch]">
            <p className="text-sm leading-[1.75] tracking-[0.01em] text-body">
              Положение прокрутки превращается в число от нуля до единицы. Это
              же число ведёт камеру по траектории и на 0.92 запускает глитч.
              Больше сцена ни от чего не зависит.
            </p>
            <p className="mt-6 text-sm leading-[1.75] tracking-[0.01em] text-accent">
              Переход, который вы только что прошли, это одна переменная.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
