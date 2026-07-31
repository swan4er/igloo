import { CONFIG } from '@/lib/config'

export function Footer() {
  return (
    <footer className="border-t border-slate-100/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-16 sm:flex-row sm:items-end sm:justify-between">
        <div className="text-2xl tracking-[0.3em] text-slate-200">
          {CONFIG.brand}
        </div>
        <p className="max-w-[42ch] text-[11px] leading-relaxed tracking-[0.2em] text-slate-600">
          Демо для ролика о вайбкодинге. 2026. Текстуры и панорама неба взяты
          с ambientCG и Poly Haven, лицензия CC0.
        </p>
      </div>
    </footer>
  )
}
