import { CONFIG } from '@/lib/config'

export function NoWebGL() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-surface px-8 text-center">
      <div className="text-2xl tracking-[0.3em]">{CONFIG.brand}</div>
      <p className="max-w-md text-sm leading-relaxed tracking-widest text-body">
        Трёхмерная сцена не запустилась: браузер не поддерживает WebGL или
        произошла ошибка отрисовки. Прокрутите вниз — весь остальной сайт
        работает как обычно.
      </p>
    </div>
  )
}
