'use client'

/**
 * Ползунок в стиле страницы: тонкая линия и квадратная ручка.
 *
 * Один на все секции, потому что живых схем на странице несколько и
 * управляются они одинаково. Значение показывается справа, чтобы его
 * можно было прочитать, не глядя на положение ручки.
 */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  format,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  /** Как показать число рядом. По умолчанию как есть */
  format?: (value: number) => string
  onChange: (value: number) => void
}) {
  return (
    <label className="flex items-center gap-4">
      <span className="w-20 shrink-0 text-[11px] uppercase tracking-[0.2em] text-muted">
        {label}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-px flex-1 cursor-pointer appearance-none bg-ink/25 outline-none [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-accent"
      />
      <span className="w-10 shrink-0 text-right text-sm tabular-nums text-ink">
        {format ? format(value) : value}
      </span>
    </label>
  )
}
