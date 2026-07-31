# План реализации: WebGL-лендинг «ледяная сфера»

> **Для агентов-исполнителей:** ОБЯЗАТЕЛЬНЫЙ СУБ-СКИЛЛ: используйте
> superpowers:subagent-driven-development (рекомендуется) или
> superpowers:executing-plans для выполнения этого плана задача за задачей.
> Шаги размечены чекбоксами (`- [ ]`) для отслеживания.

**Цель:** одностраничное демо — парящая ледяная сфера из блоков над заснеженной
равниной, реагирующая на курсор, с глитч-переходом в обычный лендинг; плюс
разбор оригинала igloo.inc для зрителей YouTube-ролика.

**Архитектура:** одно Next.js-приложение. Первая секция страницы высотой 400vh
служит «линейкой прокрутки», внутри неё холст R3F прилипает к верху окна.
Прогресс прокрутки 0..1 — единственный источник истины для камеры и эффектов;
он пишется в zustand-стор мимо React, чтобы не вызывать перерисовки. После
прогресса 0.92 включается глитч, на 1.0 сцена замораживается и открывается
обычный лендинг.

**Стек:** Next.js (App Router, TypeScript), React Three Fiber, @react-three/drei,
@react-three/postprocessing, three, zustand, maath, simplex-noise, Tailwind CSS,
Vitest.

**Спецификация:** `docs/superpowers/specs/2026-07-31-frozen-sphere-landing-design.md`

## Глобальные ограничения

- **Никакого `Math.random()` в проекте.** Всё детерминировано: индивидуальные
  фазы анимации считаются из номеров кольца и блока, стартовые позиции снежинок
  — хеш-функцией от индекса частицы.
- **Никаких самописных шейдеров.** Только штатные параметры материалов и готовые
  компоненты библиотек. Единственное допущение — 2D-канвас как карта рельефа.
- **Окна в сфере строго симметричны**, задаются направлениями из центра
  (`axes6` / `equator4` / `icosa12`) и одним углом раствора. Без шума.
- **Все настраиваемые числа — в `lib/config.ts`.** Ни одной «магической»
  константы в компонентах.
- **`transmission` (пропускание света) не используется** — на референсе его нет.
- **Фаска на блоках обязательна** (`RoundedBox` с ненулевым `radius`) — именно
  она собирает свет в яркую линию по ребру.
- Все компоненты сцены — клиентские (`'use client'`), R3F не работает на сервере.
- Тесты пишутся только для чистых функций; окружение Vitest — `node`, без jsdom.
- Язык комментариев и текстов интерфейса — русский, кроме названий пакетов и API.
- **Все ассеты только под лицензией CC0** (ambientCG, Poly Haven). Скачиваются
  скриптом `npm run assets`, в репозиторий не попадают. Менять источники на
  другие без такой же проверки лицензии нельзя.
- Из PBR-наборов берётся вариант нормалей **`NormalGL`**, не `NormalDX`.
- **Секции лендинга (задача 14) проектируются через скилл `impeccable`.** Это
  единственная часть проекта без трёхмерной картинки: там работает только
  типографика и ритм, а увидит её зритель последней. Готового кода компонентов
  в задаче 14 намеренно нет — заданы содержание, ограничения и приёмка.

---

## Карта файлов

| Файл | Ответственность |
|---|---|
| `lib/config.ts` | Все числовые настройки сцены и качества |
| `lib/store.ts` | zustand: прогресс, фаза, режим качества |
| `lib/sphere-geometry.ts` | Чистая раскладка блоков сферы и логика окон |
| `lib/scroll-progress.ts` | Чистая функция прогресса + React-хук |
| `lib/snow-canvas.ts` | 2D-канвас как карта примятого снега |
| `lib/hash.ts` | Детерминированная замена `Math.random()` |
| `lib/use-reduced-motion.ts` | Уважение к системной настройке «меньше движения» |
| `lib/use-material-textures.ts` | Загрузка комплекта PBR-карт нужного разрешения |
| `scripts/fetch-assets.mjs` | Скачивание и подготовка текстур и панорамы неба |
| `public/textures/`, `public/hdri/` | Готовые ассеты (вне репозитория) |
| `app/page.tsx` | Сборка страницы: sticky-секция + лендинг |
| `app/layout.tsx` | Шрифт, метатеги |
| `components/scene/Scene.tsx` | Canvas, свет, окружение, туман, Suspense |
| `components/scene/Sphere.tsx` | Блоки сферы + реакция на курсор |
| `components/scene/Terrain.tsx` | Земля + карта примятого снега |
| `components/scene/Snowfall.tsx` | Падающий снег |
| `components/scene/GroundFog.tsx` | Стелющийся туман по земле |
| `components/scene/CameraRig.tsx` | Камера по прогрессу |
| `components/scene/Effects.tsx` | Постобработка и глитч |
| `components/scene/Loader.tsx` | Прелоадер с процентами |
| `components/scene/NoWebGL.tsx` | Запасной вариант без WebGL |
| `components/scene/SceneBoundary.tsx` | Error boundary вокруг холста |
| `components/hud/Hud.tsx` | Надписи по углам + затемнение на глитче |
| `components/landing/HowSphere.tsx` | Секция: сфера собрана кодом |
| `components/landing/HowSnow.tsx` | Секция: снег помнит курсор |
| `components/landing/HowLight.tsx` | Секция: дорого выглядит свет |
| `components/landing/HowScroll.tsx` | Секция: всё живёт от одного числа |
| `components/landing/Footer.tsx` | Футер |
| `PRODUCT.md` | Описание продукта и аудитории для скилла `impeccable` |
| `docs/how-igloo-inc-works.md` | Бонусный разбор оригинала |

---

## Задача 1: Каркас проекта

**Файлы:**
- Создать: `package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`,
  `app/page.tsx`, `app/globals.css`, `vitest.config.ts`
- Изменить: `.gitignore`

**Интерфейсы:**
- Производит: рабочий проект Next.js с настроенным Vitest; команда
  `npm run test` запускается и проходит.

- [ ] **Шаг 1: Убрать конфликтующий .gitignore**

`create-next-app` откажется работать в папке, где уже есть `.gitignore`.
Удаляем его — он будет пересоздан, свои строки допишем на шаге 3.

```bash
rm .gitignore
```

- [ ] **Шаг 2: Создать проект Next.js**

```bash
npx create-next-app@latest . --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes
```

- [ ] **Шаг 3: Дописать свои исключения в .gitignore**

Добавить в конец `.gitignore`:

```
.playwright-mcp/
```

- [ ] **Шаг 4: Установить зависимости сцены**

```bash
npm install three @react-three/fiber @react-three/drei @react-three/postprocessing postprocessing zustand maath simplex-noise
npm install -D @types/three vitest
```

`postprocessing` ставится явно, хотя и приходит как зависимость
`@react-three/postprocessing`: из него импортируется перечисление `GlitchMode`,
и полагаться на плоскую структуру `node_modules` для прямого импорта нельзя.

- [ ] **Шаг 5: Настроить Vitest**

Создать `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
})
```

Добавить в `package.json` в раздел `scripts`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Шаг 6: Написать проверочный тест**

Создать `lib/hash.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { hash01 } from './hash'

describe('hash01', () => {
  it('возвращает число в диапазоне [0, 1)', () => {
    for (let i = 0; i < 1000; i++) {
      const v = hash01(i)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('детерминирован: одинаковый вход даёт одинаковый выход', () => {
    expect(hash01(42)).toBe(hash01(42))
    expect(hash01(7, 3)).toBe(hash01(7, 3))
  })

  it('разные входы дают разные значения', () => {
    expect(hash01(1)).not.toBe(hash01(2))
    expect(hash01(1, 0)).not.toBe(hash01(1, 1))
  })

  it('распределён достаточно равномерно', () => {
    const buckets = new Array(10).fill(0)
    for (let i = 0; i < 10000; i++) buckets[Math.floor(hash01(i) * 10)]++
    for (const count of buckets) {
      expect(count).toBeGreaterThan(700)
      expect(count).toBeLessThan(1300)
    }
  })
})
```

- [ ] **Шаг 7: Запустить тест и убедиться, что он падает**

Выполнить: `npm run test`
Ожидается: FAIL — модуль `./hash` не найден.

- [ ] **Шаг 8: Реализовать хеш-функцию**

Создать `lib/hash.ts`:

```ts
/**
 * Детерминированная замена Math.random().
 * Даёт псевдослучайное число в [0, 1) из целочисленных входов.
 * Основано на целочисленном перемешивании битов, поэтому одинаковый
 * вход всегда даёт одинаковый выход — важно, чтобы каждая загрузка
 * страницы выглядела одинаково (например, при пересъёмке дубля).
 */
export function hash01(a: number, b = 0): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b + 1, 0x165667b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  h = h ^ (h >>> 16)
  return (h >>> 0) / 4294967296
}
```

- [ ] **Шаг 9: Запустить тест и убедиться, что он проходит**

Выполнить: `npm run test`
Ожидается: PASS, 4 теста.

- [ ] **Шаг 10: Проверить, что проект собирается**

Выполнить: `npm run build`
Ожидается: сборка без ошибок.

- [ ] **Шаг 11: Коммит**

```bash
git add -A
git commit -m "Создать каркас Next.js с Vitest и детерминированным хешем"
```

**Порядок задач важен:** задача 3 скачивает текстуры и панораму неба. Без неё
задачи 7 и 9 не заработают — сцена упадёт на попытке загрузить несуществующие
файлы. Выполнять по порядку.

---

## Задача 2: Конфигурация и хранилище состояния

**Файлы:**
- Создать: `lib/config.ts`, `lib/store.ts`, `lib/store.test.ts`

**Интерфейсы:**
- Потребляет: ничего
- Производит:
  - `CONFIG` — объект со всеми настройками (структура ниже)
  - `useSceneStore` — zustand-хранилище с полями
    `progress: number`, `phase: Phase`, `quality: Quality`
  - `setProgress(p: number): void` — пишет прогресс и пересчитывает фазу
  - `setQuality(q: Quality): void`
  - `phaseFromProgress(p: number): Phase` — чистая функция
  - `type Phase = 'scene' | 'glitch' | 'landing'`
  - `type Quality = 'high' | 'low'`

- [ ] **Шаг 1: Написать падающий тест на переход фаз**

Создать `lib/store.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { phaseFromProgress, useSceneStore } from './store'

describe('phaseFromProgress', () => {
  it('до порога глитча — фаза сцены', () => {
    expect(phaseFromProgress(0)).toBe('scene')
    expect(phaseFromProgress(0.5)).toBe('scene')
    expect(phaseFromProgress(0.91)).toBe('scene')
  })

  it('на пороге глитча и выше — фаза глитча', () => {
    expect(phaseFromProgress(0.92)).toBe('glitch')
    expect(phaseFromProgress(0.99)).toBe('glitch')
  })

  it('на самом конце — фаза лендинга', () => {
    expect(phaseFromProgress(0.995)).toBe('landing')
    expect(phaseFromProgress(1)).toBe('landing')
  })

  it('монотонен: фаза не откатывается при росте прогресса', () => {
    const order = { scene: 0, glitch: 1, landing: 2 }
    let prev = -1
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const current = order[phaseFromProgress(Math.min(p, 1))]
      expect(current).toBeGreaterThanOrEqual(prev)
      prev = current
    }
  })
})

describe('useSceneStore', () => {
  beforeEach(() => {
    useSceneStore.setState({ progress: 0, phase: 'scene', quality: 'high' })
  })

  it('setProgress сохраняет прогресс и пересчитывает фазу', () => {
    useSceneStore.getState().setProgress(0.95)
    expect(useSceneStore.getState().progress).toBe(0.95)
    expect(useSceneStore.getState().phase).toBe('glitch')
  })

  it('setProgress не меняет объект состояния, если фаза та же', () => {
    useSceneStore.getState().setProgress(0.1)
    const phaseAfterFirst = useSceneStore.getState().phase
    useSceneStore.getState().setProgress(0.2)
    expect(useSceneStore.getState().phase).toBe(phaseAfterFirst)
    expect(useSceneStore.getState().progress).toBe(0.2)
  })

  it('прогресс зажимается в диапазон [0, 1]', () => {
    useSceneStore.getState().setProgress(-5)
    expect(useSceneStore.getState().progress).toBe(0)
    useSceneStore.getState().setProgress(17)
    expect(useSceneStore.getState().progress).toBe(1)
  })

  it('setQuality меняет режим качества', () => {
    useSceneStore.getState().setQuality('low')
    expect(useSceneStore.getState().quality).toBe('low')
  })
})
```

- [ ] **Шаг 2: Запустить тест и убедиться, что он падает**

Выполнить: `npm run test`
Ожидается: FAIL — модуль `./store` не найден.

- [ ] **Шаг 3: Написать конфигурацию**

Создать `lib/config.ts`:

```ts
/**
 * Все настройки демо в одном месте.
 * Меняете число — меняется картинка. Больше нигде в проекте
 * числовых констант быть не должно.
 */
export const CONFIG = {
  /** Название проекта — подставляется в HUD и лендинг */
  brand: 'CRYO',

  /** Сфера из ледяных блоков */
  sphere: {
    radius: 3,
    /** Колец по широте. Больше — мельче блоки */
    rings: 12,
    /** Доля зазора между блоками, 0..0.5. Через зазор виден свет изнутри */
    gap: 0.14,
    /** Толщина блока по нормали к поверхности */
    thickness: 0.34,
    /** Скругление рёбер — доля от толщины. НЕ ставить в 0 */
    bevel: 0.28,
    /** Высота парения над землёй */
    hoverHeight: 4.2,
    /** Наклон оси вращения, радианы */
    tilt: 0.32,
    /** Скорость вращения, радиан в секунду */
    spin: 0.06,
  },

  /** Окна: симметричные отверстия в сфере */
  windows: {
    /** axes6 — 6 окон по осям, equator4 — 4 по экватору, icosa12 — 12 */
    preset: 'axes6' as const,
    /** Угловой радиус окна в радианах. 0 — окон нет */
    angle: 0.42,
  },

  /** PBR-текстуры. Файлы кладёт скрипт `npm run assets` */
  textures: {
    /** Наст для блоков сферы (ambientCG Snow006, CC0) */
    block: 'snow-block',
    /** Рыхлый снег для земли (ambientCG Snow010A, CC0) */
    ground: 'snow-ground',
    /** Панорама неба (Poly Haven snow_field, CC0) */
    hdri: '/hdri/snow-field.hdr',
    /** Сколько раз текстура повторяется на одном блоке */
    blockRepeat: 1.5,
    /** Повторов текстуры земли на всю площадку */
    groundRepeat: 28,
    /** Сила рельефа от карты нормалей: [x, y] */
    normalScale: [1.1, 1.1] as [number, number],
  },

  /** Материал блоков */
  material: {
    color: '#c9d6e4',
    roughness: 0.72,
    metalness: 0,
    /** Свечение по контуру. Это и есть «эффект Френеля» без шейдера */
    sheen: 1,
    sheenColor: '#eaf4ff',
    sheenRoughness: 0.35,
    emissive: '#7fb4ff',
    /** Базовое свечение блока в покое */
    emissiveBase: 0.12,
    /** Прибавка к свечению под курсором */
    emissiveHover: 1.5,
  },

  /** Реакция на курсор */
  hover: {
    /** Насколько далеко от курсора чувствуется влияние, в метрах */
    radius: 1.5,
    /** Максимальное смещение блока наружу, в метрах */
    push: 0.42,
    /** Время сглаживания. Меньше — резче реакция */
    damping: 0.22,
  },

  /** Источник света внутри сферы */
  coreLight: {
    color: '#bfe0ff',
    intensity: 220,
    distance: 40,
  },

  /** Земля и снег */
  terrain: {
    /** Размер деформируемой площадки в метрах */
    areaSize: 60,
    /** Разрешение карты примятого снега, пикселей */
    snowResolution: 512,
    /** Глубина следа в метрах */
    snowDepth: 0.35,
    /** Скорость затягивания следа: доля затухания за кадр */
    snowFade: 0.012,
    /** Радиус кисти под курсором, в метрах */
    brushRadius: 1.1,
    /** Амплитуда холмов */
    hillHeight: 1.4,
    /** Масштаб холмов: меньше — крупнее */
    hillScale: 0.045,
    color: '#e8eef6',
    /** Размер дальней недеформируемой плоскости */
    farSize: 400,
  },

  /** Падающий снег */
  snowfall: {
    count: 3000,
    /** Размер области, в которой живут частицы */
    area: 40,
    height: 25,
    fallSpeed: 0.9,
    driftSpeed: 0.35,
    size: 0.07,
  },

  /** Туман сцены */
  fog: {
    color: '#aebdcd',
    density: 0.022,
  },

  /** Камера: ключевые точки пролёта. Порядок = порядок прокрутки */
  camera: {
    fov: 42,
    positions: [
      [0, 4.6, 6.5],
      [4.5, 5.6, 11],
      [7, 8.5, 20],
      [4, 13, 34],
    ] as [number, number, number][],
    targets: [
      [0, 4.2, 0],
      [0, 4.2, 0],
      [0, 3.6, 0],
      [0, 2.4, 0],
    ] as [number, number, number][],
    /** Амплитуда живого дрожания камеры, метры */
    shake: 0.035,
    /** Насколько камера ведётся за мышью */
    parallax: 0.4,
  },

  /** Пороги фаз по прогрессу прокрутки */
  phases: {
    glitchStart: 0.92,
    landingStart: 0.995,
  },

  /** Постобработка */
  effects: {
    bloomIntensity: 0.9,
    bloomThreshold: 0.62,
    bloomSmoothing: 0.6,
    dofFocusDistance: 0.012,
    dofFocalLength: 0.045,
    dofBokehScale: 3.5,
    noiseOpacity: 0.035,
    vignetteDarkness: 0.75,
  },

  /** Направленный свет-«солнце»: низкое, чтобы следы отбрасывали тень */
  sun: {
    position: [-14, 9, -10] as [number, number, number],
    intensity: 1.1,
    color: '#e8f0ff',
    /** Размер карты теней. Больше — чётче край тени, но дороже */
    shadowMapSize: 2048,
    /** Половина ширины области, которую покрывают тени, в метрах */
    shadowArea: 22,
  },

  /** Что отключается в облегчённом режиме */
  low: {
    rings: 8,
    terrainSegments: 128,
    snowfallCount: 1000,
    snowResolution: 256,
    /** В облегчённом режиме берутся карты 1K вместо 2K */
    textureSize: '1k',
    shadows: false,
  },

  /** Общие параметры качества */
  quality: {
    terrainSegments: 256,
    dprHigh: [1, 2] as [number, number],
    dprLow: [1, 1] as [number, number],
    /** Разрешение карт в обычном режиме */
    textureSize: '2k',
    shadows: true,
  },

  /** Стелющийся по земле туман */
  groundFog: {
    /** Размер плоскости с туманом */
    size: 120,
    /** Высота над землёй */
    height: 0.8,
    /** Разрешение шумовой текстуры */
    resolution: 256,
    /** Скорость сползания текстуры, единиц UV в секунду */
    driftSpeed: 0.012,
    opacity: 0.5,
    color: '#dfe8f2',
  },

  /** Цвет, в который уходит экран на глитче */
  glitchColor: '#0b0e12',
}
```

**Важно: без `as const` в конце.** Модификатор `readonly`, который он навешивает
на все вложенные массивы, конфликтует с типами three.js — конструкторы вроде
`new Vector3(...position)` требуют изменяемых кортежей. Литеральные типы там,
где они нужны, уже заданы точечно (`preset: 'axes6' as const`).

- [ ] **Шаг 4: Написать хранилище состояния**

Создать `lib/store.ts`:

```ts
import { create } from 'zustand'
import { CONFIG } from './config'

export type Phase = 'scene' | 'glitch' | 'landing'
export type Quality = 'high' | 'low'

/** Чистая функция: какая фаза соответствует прогрессу прокрутки */
export function phaseFromProgress(progress: number): Phase {
  if (progress >= CONFIG.phases.landingStart) return 'landing'
  if (progress >= CONFIG.phases.glitchStart) return 'glitch'
  return 'scene'
}

type SceneState = {
  /**
   * Прогресс прокрутки 0..1. Обновляется до 60 раз в секунду,
   * поэтому компоненты НЕ должны на него подписываться —
   * читайте его через useSceneStore.getState().progress внутри useFrame.
   */
  progress: number
  /** Меняется трижды за сессию, на неё подписываться можно */
  phase: Phase
  quality: Quality
  setProgress: (progress: number) => void
  setQuality: (quality: Quality) => void
}

export const useSceneStore = create<SceneState>((set, get) => ({
  progress: 0,
  phase: 'scene',
  quality: 'high',
  setProgress: (raw) => {
    const progress = Math.min(1, Math.max(0, raw))
    const phase = phaseFromProgress(progress)
    if (phase === get().phase) set({ progress })
    else set({ progress, phase })
  },
  setQuality: (quality) => set({ quality }),
}))
```

- [ ] **Шаг 5: Запустить тесты и убедиться, что они проходят**

Выполнить: `npm run test`
Ожидается: PASS, все тесты `store` и `hash`.

- [ ] **Шаг 6: Коммит**

```bash
git add -A
git commit -m "Добавить конфигурацию сцены и хранилище состояния"
```

---

## Задача 3: Скачивание и подготовка ассетов

**Файлы:**
- Создать: `scripts/fetch-assets.mjs`, `public/CREDITS.md`
- Изменить: `package.json` (скрипт `assets`), `.gitignore`

**Интерфейсы:**
- Производит: `public/textures/{snow-block,snow-ground}-{2k,1k}-{color,normal,roughness}.webp`
  и `public/hdri/snow-field.hdr`; команда `npm run assets`

Карта затенения (`AmbientOcclusion`) из наборов сознательно не берётся: затенение
нам нужно только внутри следов от курсора, а его мы рисуем сами (задача 9).

Все материалы — под лицензией **CC0**: использование в любых целях, включая
коммерческие, без указания авторства и без каких-либо условий. Это проверено,
менять источники на другие без такой же проверки нельзя.

| Что | Источник | Идентификатор |
|---|---|---|
| Наст для блоков сферы | ambientCG | `Snow006` |
| Рыхлый снег для земли | ambientCG | `Snow010A` |
| Панорама неба | Poly Haven | `snow_field` |

- [ ] **Шаг 1: Установить инструменты подготовки**

```bash
npm install -D sharp adm-zip
```

Обе библиотеки нужны только скрипту и в готовый сайт не попадают.

- [ ] **Шаг 2: Написать скрипт**

Создать `scripts/fetch-assets.mjs`:

```js
// Скачивает текстуры и панораму неба, распаковывает и готовит для веба.
// Запуск: npm run assets
import { mkdir, writeFile, readFile, access } from 'node:fs/promises'
import { join } from 'node:path'
import AdmZip from 'adm-zip'
import sharp from 'sharp'

const TEXTURES_DIR = 'public/textures'
const HDRI_DIR = 'public/hdri'
const CACHE_DIR = '.assets-cache'

/** Наборы карт с ambientCG. Ключ — имя, под которым карты лягут в public */
const MATERIALS = [
  { name: 'snow-block', id: 'Snow006' },
  { name: 'snow-ground', id: 'Snow010A' },
]

/**
 * Какие карты забираем из архива и как называем.
 * NormalGL, а не NormalDX: это разные соглашения о направлении оси Y,
 * three.js работает с вариантом OpenGL. Перепутанный файл вывернет
 * освещение наизнанку — рельеф станет вдавленным вместо выпуклого.
 */
const MAPS = [
  { suffix: 'Color', out: 'color', quality: 82 },
  { suffix: 'NormalGL', out: 'normal', quality: 95 },
  { suffix: 'Roughness', out: 'roughness', quality: 82 },
]

const RESOLUTIONS = ['2K', '1K']

const HDRI = {
  name: 'snow-field',
  url: 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/snow_field_2k.hdr',
}

async function exists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function download(url, destination) {
  if (await exists(destination)) {
    console.log(`  уже скачано: ${destination}`)
    return
  }
  console.log(`  качаю ${url}`)
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Не удалось скачать ${url}: HTTP ${response.status}`)
  }
  await writeFile(destination, Buffer.from(await response.arrayBuffer()))
}

async function prepareMaterial(material) {
  for (const resolution of RESOLUTIONS) {
    const archiveName = `${material.id}_${resolution}-JPG.zip`
    const archivePath = join(CACHE_DIR, archiveName)

    console.log(`${material.name} ${resolution}:`)
    await download(
      `https://ambientcg.com/get?file=${archiveName}`,
      archivePath
    )

    const zip = new AdmZip(await readFile(archivePath))
    const entries = zip.getEntries()

    for (const map of MAPS) {
      const wanted = `${material.id}_${resolution}-JPG_${map.suffix}.jpg`
      const entry = entries.find((e) => e.entryName === wanted)
      if (!entry) {
        throw new Error(`В архиве ${archiveName} нет файла ${wanted}`)
      }

      const target = join(
        TEXTURES_DIR,
        `${material.name}-${resolution.toLowerCase()}-${map.out}.webp`
      )
      await sharp(entry.getData())
        .webp({ quality: map.quality })
        .toFile(target)
      console.log(`  готово: ${target}`)
    }
  }
}

async function main() {
  await mkdir(TEXTURES_DIR, { recursive: true })
  await mkdir(HDRI_DIR, { recursive: true })
  await mkdir(CACHE_DIR, { recursive: true })

  for (const material of MATERIALS) {
    await prepareMaterial(material)
  }

  console.log('панорама неба:')
  await download(HDRI.url, join(HDRI_DIR, `${HDRI.name}.hdr`))

  console.log('\nГотово. Все ассеты под лицензией CC0, см. public/CREDITS.md')
}

main().catch((error) => {
  console.error('\nОшибка подготовки ассетов:', error.message)
  process.exit(1)
})
```

- [ ] **Шаг 3: Добавить команду в package.json**

В раздел `scripts` добавить:

```json
"assets": "node scripts/fetch-assets.mjs"
```

- [ ] **Шаг 4: Исключить скачанное из репозитория**

Дописать в `.gitignore`:

```
public/textures/
public/hdri/
.assets-cache/
```

Сами файлы в репозиторий не кладём: они восстанавливаются одной командой, а
репозиторий остаётся лёгким.

- [ ] **Шаг 5: Написать CREDITS.md**

Создать `public/CREDITS.md`:

```markdown
# Источники ассетов

Все материалы распространяются под лицензией CC0 (общественное достояние):
их можно использовать в любых целях, включая коммерческие, без указания
авторства. Ссылки приведены из уважения к авторам, а не по требованию лицензии.

## Текстуры

- Наст для блоков сферы: [Snow006](https://ambientcg.com/view?id=Snow006), ambientCG
- Снег для земли: [Snow010A](https://ambientcg.com/view?id=Snow010A), ambientCG

## Панорама неба

- [Snow Field](https://polyhaven.com/a/snow_field), Poly Haven

Восстановить все файлы: `npm run assets`
```

- [ ] **Шаг 6: Запустить и проверить результат**

Выполнить: `npm run assets`

Ожидается: команда отрабатывает без ошибок; в `public/textures/` появляется
12 файлов (два материала × два разрешения × три карты), в `public/hdri/` —
один файл панорамы.

Проверить фактический вес:

```bash
du -sh public/textures public/hdri
```

Ожидается: около 7,5 МБ (6,1 МБ текстуры и 1,3 МБ панорама). Если заметно
больше — снижать качество у карты шероховатости: она шумная, весит
непропорционально много и терпима к артефактам. Качество нормалей не трогать.

- [ ] **Шаг 7: Посмотреть карты глазами**

Открыть `public/textures/snow-block-2k-color.webp` и
`public/textures/snow-block-2k-normal.webp` в просмотрщике.

Ожидается: первая — серовато-белая крапчатая поверхность плотного снега;
вторая — сине-фиолетовая карта нормалей (именно такой цвет у неё в норме, это
не ошибка: в цвете закодировано направление наклона поверхности).

- [ ] **Шаг 8: Коммит**

```bash
git add -A
git commit -m "Добавить скрипт скачивания и подготовки ассетов"
```

---

## Задача 4: Раскладка блоков сферы

**Файлы:**
- Создать: `lib/sphere-geometry.ts`, `lib/sphere-geometry.test.ts`

**Интерфейсы:**
- Потребляет: `CONFIG` из `lib/config.ts`
- Производит:
  - `type Block = { position: [number, number, number]; quaternion: [number, number, number, number]; size: [number, number, number]; ring: number; index: number }`
  - `type WindowPreset = 'axes6' | 'equator4' | 'icosa12'`
  - `windowDirections(preset: WindowPreset): [number, number, number][]`
  - `isInWindow(dir: [number, number, number], preset: WindowPreset, angle: number): boolean`
  - `buildSphereBlocks(options?: Partial<SphereOptions>): Block[]`
  - `type SphereOptions = { radius: number; rings: number; gap: number; thickness: number; preset: WindowPreset; windowAngle: number }`

- [ ] **Шаг 1: Написать падающие тесты**

Создать `lib/sphere-geometry.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import {
  buildSphereBlocks,
  isInWindow,
  windowDirections,
  type WindowPreset,
} from './sphere-geometry'

/** Поворот вектора вокруг оси Y на заданный угол */
function rotateY(
  v: [number, number, number],
  angle: number
): [number, number, number] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]
}

/** Поворот вектора вокруг оси X на заданный угол */
function rotateX(
  v: [number, number, number],
  angle: number
): [number, number, number] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]
}

/** Равномерная сетка направлений на сфере для проверок симметрии */
function sampleDirections(count: number): [number, number, number][] {
  const out: [number, number, number][] = []
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = i * 2.399963229728653
    out.push([r * Math.cos(theta), y, r * Math.sin(theta)])
  }
  return out
}

describe('windowDirections', () => {
  it('даёт правильное количество направлений', () => {
    expect(windowDirections('axes6')).toHaveLength(6)
    expect(windowDirections('equator4')).toHaveLength(4)
    expect(windowDirections('icosa12')).toHaveLength(12)
  })

  it('все направления единичной длины', () => {
    for (const preset of ['axes6', 'equator4', 'icosa12'] as WindowPreset[]) {
      for (const [x, y, z] of windowDirections(preset)) {
        expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6)
      }
    }
  })
})

describe('isInWindow — симметрия', () => {
  it('equator4 инвариантен к повороту на 90° вокруг вертикали', () => {
    for (const dir of sampleDirections(500)) {
      const rotated = rotateY(dir, Math.PI / 2)
      expect(isInWindow(rotated, 'equator4', 0.4)).toBe(
        isInWindow(dir, 'equator4', 0.4)
      )
    }
  })

  it('axes6 инвариантен к поворотам на 90° вокруг вертикали и вокруг X', () => {
    for (const dir of sampleDirections(500)) {
      expect(isInWindow(rotateY(dir, Math.PI / 2), 'axes6', 0.4)).toBe(
        isInWindow(dir, 'axes6', 0.4)
      )
      expect(isInWindow(rotateX(dir, Math.PI / 2), 'axes6', 0.4)).toBe(
        isInWindow(dir, 'axes6', 0.4)
      )
    }
  })

  it('при нулевом угле окон нет', () => {
    for (const dir of sampleDirections(200)) {
      expect(isInWindow(dir, 'axes6', 0)).toBe(false)
    }
  })

  it('направление окна всегда внутри окна при положительном угле', () => {
    for (const dir of windowDirections('icosa12')) {
      expect(isInWindow(dir, 'icosa12', 0.1)).toBe(true)
    }
  })
})

describe('buildSphereBlocks', () => {
  it('детерминирован: два вызова дают идентичный результат', () => {
    const a = buildSphereBlocks()
    const b = buildSphereBlocks()
    expect(a).toEqual(b)
  })

  it('все блоки лежат на сфере заданного радиуса', () => {
    const blocks = buildSphereBlocks({ radius: 5 })
    expect(blocks.length).toBeGreaterThan(0)
    for (const { position } of blocks) {
      expect(Math.hypot(...position)).toBeCloseTo(5, 6)
    }
  })

  it('кватернионы нормированы', () => {
    for (const { quaternion } of buildSphereBlocks()) {
      expect(Math.hypot(...quaternion)).toBeCloseTo(1, 6)
    }
  })

  it('блоки не пересекаются: соседи по кольцу разнесены на зазор', () => {
    const gap = 0.2
    const blocks = buildSphereBlocks({ gap, windowAngle: 0 })
    const byRing = new Map<number, typeof blocks>()
    for (const block of blocks) {
      const list = byRing.get(block.ring) ?? []
      list.push(block)
      byRing.set(block.ring, list)
    }
    for (const list of byRing.values()) {
      if (list.length < 2) continue
      const sorted = [...list].sort((a, b) => a.index - b.index)
      for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i]
        const b = sorted[(i + 1) % sorted.length]
        const distance = Math.hypot(
          a.position[0] - b.position[0],
          a.position[1] - b.position[1],
          a.position[2] - b.position[2]
        )
        // расстояние между центрами должно быть больше суммы полуширин
        expect(distance).toBeGreaterThan((a.size[0] + b.size[0]) / 2)
      }
    }
  })

  it('количество блоков растёт при увеличении числа колец', () => {
    const few = buildSphereBlocks({ rings: 6, windowAngle: 0 })
    const many = buildSphereBlocks({ rings: 14, windowAngle: 0 })
    expect(many.length).toBeGreaterThan(few.length)
  })

  it('окна монотонно вырезают блоки при росте угла', () => {
    const counts = [0, 0.2, 0.4, 0.6].map(
      (windowAngle) => buildSphereBlocks({ windowAngle }).length
    )
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeLessThanOrEqual(counts[i - 1])
    }
    expect(counts[counts.length - 1]).toBeLessThan(counts[0])
  })

  it('нумерация блоков внутри кольца непрерывна до вырезания окон', () => {
    const blocks = buildSphereBlocks({ windowAngle: 0 })
    const byRing = new Map<number, number[]>()
    for (const block of blocks) {
      const list = byRing.get(block.ring) ?? []
      list.push(block.index)
      byRing.set(block.ring, list)
    }
    for (const indices of byRing.values()) {
      const sorted = [...indices].sort((a, b) => a - b)
      expect(sorted).toEqual(sorted.map((_, i) => i))
    }
  })
})
```

- [ ] **Шаг 2: Запустить тесты и убедиться, что они падают**

Выполнить: `npm run test`
Ожидается: FAIL — модуль `./sphere-geometry` не найден.

- [ ] **Шаг 3: Реализовать раскладку**

Создать `lib/sphere-geometry.ts`:

```ts
import { Quaternion, Vector3 } from 'three'
import { CONFIG } from './config'

export type WindowPreset = 'axes6' | 'equator4' | 'icosa12'

export type Block = {
  /** Центр блока в локальных координатах сферы */
  position: [number, number, number]
  /** Поворот: лицевая грань смотрит от центра сферы */
  quaternion: [number, number, number, number]
  /** Ширина вдоль кольца, высота вдоль меридиана, толщина по нормали */
  size: [number, number, number]
  ring: number
  index: number
}

export type SphereOptions = {
  radius: number
  rings: number
  gap: number
  thickness: number
  preset: WindowPreset
  windowAngle: number
}

const PHI = (1 + Math.sqrt(5)) / 2

function normalize(v: [number, number, number]): [number, number, number] {
  const length = Math.hypot(v[0], v[1], v[2])
  return [v[0] / length, v[1] / length, v[2] / length]
}

/**
 * Направления, в которых прожигаются окна.
 * Взяты из правильных многогранников, поэтому симметрия
 * обеспечена самим построением — никакого шума и случайности.
 */
export function windowDirections(
  preset: WindowPreset
): [number, number, number][] {
  if (preset === 'equator4') {
    return [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ]
  }
  if (preset === 'axes6') {
    return [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ]
  }
  // Двенадцать вершин икосаэдра
  const raw: [number, number, number][] = []
  for (const s1 of [1, -1]) {
    for (const s2 of [1, -1]) {
      raw.push([0, s1 * 1, s2 * PHI])
      raw.push([s1 * 1, s2 * PHI, 0])
      raw.push([s1 * PHI, 0, s2 * 1])
    }
  }
  return raw.map(normalize)
}

/**
 * Попадает ли направление в одно из окон.
 * Окно — конус вокруг направления с угловым радиусом `angle`.
 */
export function isInWindow(
  dir: [number, number, number],
  preset: WindowPreset,
  angle: number
): boolean {
  if (angle <= 0) return false
  const unit = normalize(dir)
  const threshold = Math.cos(angle)
  for (const w of windowDirections(preset)) {
    const dot = unit[0] * w[0] + unit[1] * w[1] + unit[2] * w[2]
    if (dot > threshold) return true
  }
  return false
}

const FORWARD = new Vector3(0, 0, 1)

/**
 * Раскладывает блоки по сфере кольцами.
 * Кольца режутся по широте, число блоков в кольце пропорционально
 * длине его окружности, каждый второй ряд сдвинут на полблока —
 * чтобы швы не выстраивались в вертикальные линии, как в кладке.
 */
export function buildSphereBlocks(
  options: Partial<SphereOptions> = {}
): Block[] {
  const radius = options.radius ?? CONFIG.sphere.radius
  const rings = options.rings ?? CONFIG.sphere.rings
  const gap = options.gap ?? CONFIG.sphere.gap
  const thickness = options.thickness ?? CONFIG.sphere.thickness
  const preset = options.preset ?? CONFIG.windows.preset
  const windowAngle = options.windowAngle ?? CONFIG.windows.angle

  const blocks: Block[] = []
  // Высота кольца по меридиану — одинакова для всех колец
  const ringHeight = (Math.PI * radius) / rings
  const quaternion = new Quaternion()
  const direction = new Vector3()

  for (let ring = 0; ring < rings; ring++) {
    // Полярный угол берётся в середине кольца
    const theta = ((ring + 0.5) * Math.PI) / rings
    const ringRadius = radius * Math.sin(theta)
    const circumference = 2 * Math.PI * ringRadius
    const count = Math.max(1, Math.round(circumference / ringHeight))
    // Кирпичная перевязка: каждый второй ряд сдвинут на полшага
    const phaseShift = ((ring % 2) * Math.PI) / count

    for (let index = 0; index < count; index++) {
      const phi = (index * 2 * Math.PI) / count + phaseShift
      const dir: [number, number, number] = [
        Math.sin(theta) * Math.cos(phi),
        Math.cos(theta),
        Math.sin(theta) * Math.sin(phi),
      ]

      if (isInWindow(dir, preset, windowAngle)) continue

      direction.set(dir[0], dir[1], dir[2])
      quaternion.setFromUnitVectors(FORWARD, direction)

      const width = (circumference / count) * (1 - gap)
      const height = ringHeight * (1 - gap)

      blocks.push({
        position: [dir[0] * radius, dir[1] * radius, dir[2] * radius],
        quaternion: [quaternion.x, quaternion.y, quaternion.z, quaternion.w],
        size: [Math.max(width, 0.01), Math.max(height, 0.01), thickness],
        ring,
        index,
      })
    }
  }

  return blocks
}
```

- [ ] **Шаг 4: Запустить тесты и убедиться, что они проходят**

Выполнить: `npm run test`
Ожидается: PASS, все тесты `sphere-geometry`.

- [ ] **Шаг 5: Коммит**

```bash
git add -A
git commit -m "Добавить процедурную раскладку блоков сферы с симметричными окнами"
```

---

## Задача 5: Прогресс прокрутки

**Файлы:**
- Создать: `lib/scroll-progress.ts`, `lib/scroll-progress.test.ts`

**Интерфейсы:**
- Потребляет: `useSceneStore` из `lib/store.ts`
- Производит:
  - `computeProgress(sectionTop: number, sectionHeight: number, scrollY: number, viewportHeight: number): number` — чистая функция
  - `useScrollProgress(ref: RefObject<HTMLElement | null>): void` — хук, вешает
    слушатель прокрутки и пишет результат в хранилище

**Замечание к спецификации:** спека предполагала тест хука в jsdom. Вместо этого
вся логика вынесена в чистую функцию `computeProgress`, а хук остаётся тонкой
обёрткой над ней — так тест проверяет ту же логику, но не требует поднимать
браузерное окружение.

- [ ] **Шаг 1: Написать падающий тест**

Создать `lib/scroll-progress.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { computeProgress } from './scroll-progress'

// Секция начинается в самом верху страницы, её высота 4 экрана по 800px
const TOP = 0
const HEIGHT = 3200
const VIEWPORT = 800

describe('computeProgress', () => {
  it('в начале секции даёт 0', () => {
    expect(computeProgress(TOP, HEIGHT, 0, VIEWPORT)).toBe(0)
  })

  it('в конце секции даёт 1', () => {
    // прокручиваемая длина = 3200 - 800 = 2400
    expect(computeProgress(TOP, HEIGHT, 2400, VIEWPORT)).toBe(1)
  })

  it('на середине даёт 0.5', () => {
    expect(computeProgress(TOP, HEIGHT, 1200, VIEWPORT)).toBeCloseTo(0.5, 6)
  })

  it('не выходит за границы при прокрутке дальше секции', () => {
    expect(computeProgress(TOP, HEIGHT, 99999, VIEWPORT)).toBe(1)
    expect(computeProgress(TOP, HEIGHT, -500, VIEWPORT)).toBe(0)
  })

  it('учитывает смещение секции от верха страницы', () => {
    expect(computeProgress(1000, HEIGHT, 1000, VIEWPORT)).toBe(0)
    expect(computeProgress(1000, HEIGHT, 2200, VIEWPORT)).toBeCloseTo(0.5, 6)
  })

  it('не делит на ноль, если секция не выше экрана', () => {
    expect(computeProgress(TOP, 800, 0, VIEWPORT)).toBe(0)
    expect(computeProgress(TOP, 400, 100, VIEWPORT)).toBe(0)
  })

  it('монотонно растёт вместе с прокруткой', () => {
    let prev = -1
    for (let y = 0; y <= 2400; y += 100) {
      const value = computeProgress(TOP, HEIGHT, y, VIEWPORT)
      expect(value).toBeGreaterThanOrEqual(prev)
      prev = value
    }
  })
})
```

- [ ] **Шаг 2: Запустить тест и убедиться, что он падает**

Выполнить: `npm run test`
Ожидается: FAIL — модуль `./scroll-progress` не найден.

- [ ] **Шаг 3: Реализовать функцию и хук**

Создать `lib/scroll-progress.ts`:

```ts
'use client'

import { useEffect, type RefObject } from 'react'
import { useSceneStore } from './store'

/**
 * Прогресс прокрутки внутри секции: 0 — секция только коснулась верха окна,
 * 1 — секция полностью прокручена.
 * Вынесено в чистую функцию, чтобы логику можно было проверить тестами
 * без браузера.
 */
export function computeProgress(
  sectionTop: number,
  sectionHeight: number,
  scrollY: number,
  viewportHeight: number
): number {
  const scrollable = sectionHeight - viewportHeight
  if (scrollable <= 0) return 0
  const raw = (scrollY - sectionTop) / scrollable
  return Math.min(1, Math.max(0, raw))
}

/**
 * Следит за прокруткой и пишет прогресс в хранилище.
 * Значение обновляется в кадре анимации, а не напрямую в обработчике —
 * так браузер не пересчитывает раскладку на каждое событие прокрутки.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>): void {
  const setProgress = useSceneStore((state) => state.setProgress)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const element = ref.current
      if (!element) return
      const top = element.offsetTop
      const height = element.offsetHeight
      setProgress(computeProgress(top, height, window.scrollY, window.innerHeight))
    }

    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [ref, setProgress])
}
```

- [ ] **Шаг 4: Запустить тесты и убедиться, что они проходят**

Выполнить: `npm run test`
Ожидается: PASS.

- [ ] **Шаг 5: Коммит**

```bash
git add -A
git commit -m "Добавить расчёт прогресса прокрутки"
```

---

## Задача 6: Каркас страницы и пустая сцена

**Файлы:**
- Создать: `components/scene/Scene.tsx`, `components/scene/Loader.tsx`,
  `components/hud/Hud.tsx`
- Изменить: `app/layout.tsx`, `app/page.tsx`, `app/globals.css`

**Интерфейсы:**
- Потребляет: `useScrollProgress`, `useSceneStore`, `CONFIG`
- Производит:
  - `<Scene />` — холст R3F со светом, окружением и туманом; принимает детей
  - `<Hud />` — надписи по углам и слой затемнения
  - Страница с sticky-секцией высотой 400vh

- [ ] **Шаг 1: Настроить шрифт и метатеги**

Заменить `app/layout.tsx`:

```tsx
import type { Metadata } from 'next'
import { IBM_Plex_Mono } from 'next/font/google'
import './globals.css'

const mono = IBM_Plex_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-mono',
})

export const metadata: Metadata = {
  title: 'CRYO',
  description: 'Демо WebGL-лендинга: ледяная сфера над заснеженной равниной',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className={mono.variable}>
      <body className="bg-[#0b0e12] font-[family-name:var(--font-mono)] text-slate-200 antialiased">
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Шаг 2: Написать прелоадер**

Создать `components/scene/Loader.tsx`:

```tsx
'use client'

import { Html, useProgress } from '@react-three/drei'

export function Loader() {
  const { progress } = useProgress()
  return (
    <Html center>
      <div className="whitespace-nowrap text-xs tracking-widest text-slate-300">
        {Math.round(progress)}%
      </div>
    </Html>
  )
}
```

- [ ] **Шаг 3: Написать каркас сцены**

Создать `components/scene/Scene.tsx`:

```tsx
'use client'

import { Suspense, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { Loader } from './Loader'

export function Scene({ children }: { children?: ReactNode }) {
  const phase = useSceneStore((state) => state.phase)
  const quality = useSceneStore((state) => state.quality)
  const shadows = quality === 'high' ? CONFIG.quality.shadows : CONFIG.low.shadows

  return (
    <Canvas
      // На фазе лендинга сцена полностью замораживается: в режиме 'never'
      // кадры не рендерятся вообще, поэтому лендинг ничего не тормозит.
      frameloop={phase === 'landing' ? 'never' : 'always'}
      dpr={quality === 'high' ? CONFIG.quality.dprHigh : CONFIG.quality.dprLow}
      camera={{ fov: CONFIG.camera.fov, position: CONFIG.camera.positions[0], near: 0.1, far: 600 }}
      gl={{ antialias: true }}
      shadows={shadows ? 'soft' : false}
    >
      <color attach="background" args={[CONFIG.fog.color]} />
      <fogExp2 attach="fog" args={[CONFIG.fog.color, CONFIG.fog.density]} />

      <Suspense fallback={<Loader />}>
        {/* Панорама снежного поля задаёт весь свет и отражения.
            Файл локальный: его кладёт `npm run assets` */}
        <Environment files={CONFIG.textures.hdri} environmentIntensity={0.55} />
        <ambientLight intensity={0.25} />
        {/* Солнце стоит низко и отбрасывает тени — без теней
            следы на снегу почти не читаются */}
        <directionalLight
          position={CONFIG.sun.position}
          intensity={CONFIG.sun.intensity}
          color={CONFIG.sun.color}
          castShadow={shadows}
          shadow-mapSize={[CONFIG.sun.shadowMapSize, CONFIG.sun.shadowMapSize]}
          shadow-camera-left={-CONFIG.sun.shadowArea}
          shadow-camera-right={CONFIG.sun.shadowArea}
          shadow-camera-top={CONFIG.sun.shadowArea}
          shadow-camera-bottom={-CONFIG.sun.shadowArea}
          shadow-camera-far={80}
          shadow-bias={-0.0008}
        />
        {children}
      </Suspense>
    </Canvas>
  )
}
```

Про `Environment preset`: панорама неба скачивается из сети при первом запуске
(несколько мегабайт) и потом кэшируется браузером. Первая загрузка на медленном
соединении будет заметной — это нормально, ради неё и сделан прелоадер. Полного
офлайна проект не поддерживает.

- [ ] **Шаг 4: Написать HUD**

Создать `components/hud/Hud.tsx`:

```tsx
'use client'

import { useEffect, useRef } from 'react'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'

/**
 * Надписи по углам и слой затемнения.
 * Прозрачность слоя обновляется напрямую через ref, а не через состояние
 * React: прогресс меняется каждый кадр, и перерисовка дерева на каждое
 * значение уронила бы частоту кадров.
 */
export function Hud() {
  const overlayRef = useRef<HTMLDivElement>(null)
  const cornersRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      const progress = useSceneStore.getState().progress
      const { glitchStart, landingStart } = CONFIG.phases
      const fade = Math.min(
        1,
        Math.max(0, (progress - glitchStart) / (landingStart - glitchStart))
      )
      if (overlayRef.current) overlayRef.current.style.opacity = String(fade)
      if (cornersRef.current) {
        cornersRef.current.style.opacity = String(Math.max(0, 1 - progress * 2.2))
      }
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <>
      <div
        ref={cornersRef}
        className="pointer-events-none absolute inset-0 p-6 text-[11px] uppercase leading-relaxed tracking-[0.2em] text-slate-100/90 sm:p-10"
      >
        <div className="absolute left-6 top-6 sm:left-10 sm:top-10">
          <div className="text-2xl font-medium tracking-[0.3em]">{CONFIG.brand}</div>
          <div className="mt-3 normal-case tracking-widest text-slate-100/60">
            // Copyright © 2026
            <br />
            Все права защищены.
          </div>
        </div>

        <div className="absolute right-6 top-6 max-w-[15rem] text-right sm:right-10 sm:top-10">
          <div className="text-slate-100/60">////// Манифест</div>
          <div className="mt-3 normal-case tracking-widest">
            Мы строим тишину, в которой слышно, как растёт лёд.
          </div>
        </div>

        <div className="absolute bottom-6 left-6 normal-case tracking-widest sm:bottom-10 sm:left-10">
          Крутите вниз.
          <br />
          Наведите курсор на снег.
        </div>
      </div>

      <div
        ref={overlayRef}
        className="pointer-events-none absolute inset-0 opacity-0"
        style={{ backgroundColor: CONFIG.glitchColor }}
      />
    </>
  )
}
```

- [ ] **Шаг 5: Собрать страницу**

Заменить `app/page.tsx`:

```tsx
'use client'

import { useRef } from 'react'
import { Scene } from '@/components/scene/Scene'
import { Hud } from '@/components/hud/Hud'
import { useScrollProgress } from '@/lib/scroll-progress'

export default function Home() {
  const sectionRef = useRef<HTMLElement>(null)
  useScrollProgress(sectionRef)

  return (
    <main>
      <section ref={sectionRef} className="relative h-[400vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <Scene>
            <mesh position={[0, 4.2, 0]}>
              <sphereGeometry args={[2, 32, 32]} />
              <meshStandardMaterial color="#c9d6e4" roughness={0.7} />
            </mesh>
          </Scene>
          <Hud />
        </div>
      </section>

      <section className="flex h-screen items-center justify-center bg-[#0b0e12]">
        <p className="text-sm tracking-[0.3em] text-slate-400">ЗДЕСЬ БУДЕТ ЛЕНДИНГ</p>
      </section>
    </main>
  )
}
```

- [ ] **Шаг 6: Добавить базовые стили**

Дописать в конец `app/globals.css`:

```css
html {
  scroll-behavior: auto;
}

body {
  overflow-x: hidden;
}
```

- [ ] **Шаг 7: Запустить и проверить глазами**

Выполнить: `npm run dev`, открыть `http://localhost:3000`.
Ожидается: серо-голубой фон, сфера-заглушка по центру, надписи по углам,
при прокрутке надписи гаснут, в конце секции экран уходит в тёмный цвет,
дальше видна заглушка лендинга. В консоли браузера нет ошибок.

- [ ] **Шаг 8: Коммит**

```bash
git add -A
git commit -m "Собрать каркас страницы со sticky-сценой и HUD"
```

---

## Задача 7: Сфера из ледяных блоков

**Файлы:**
- Создать: `lib/use-material-textures.ts`, `components/scene/Sphere.tsx`
- Изменить: `app/page.tsx`

**Интерфейсы:**
- Потребляет: `buildSphereBlocks`, `CONFIG`, файлы из `npm run assets`
- Производит:
  - `useMaterialTextures(name: string, repeat: number)` — грузит комплект
    PBR-карт нужного разрешения и настраивает повторение
  - `<Sphere />` — группа блоков со светом внутри, вращается вокруг
    наклонённой оси

- [ ] **Шаг 1: Написать хук загрузки текстур**

Создать `lib/use-material-textures.ts`:

```ts
'use client'

import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { NoColorSpace, RepeatWrapping, SRGBColorSpace } from 'three'
import { CONFIG } from './config'
import { useSceneStore } from './store'

/**
 * Загружает комплект PBR-карт: цвет, нормали, шероховатость.
 * Разрешение выбирается по текущему режиму качества, поэтому на слабой
 * машине и на телефоне грузятся карты 1K вместо 2K.
 */
export function useMaterialTextures(name: string, repeat: number) {
  const quality = useSceneStore((state) => state.quality)
  const size =
    quality === 'high' ? CONFIG.quality.textureSize : CONFIG.low.textureSize
  const base = `/textures/${name}-${size}`

  const textures = useTexture({
    map: `${base}-color.webp`,
    normalMap: `${base}-normal.webp`,
    roughnessMap: `${base}-roughness.webp`,
  })

  useMemo(() => {
    // Карта цвета хранит именно цвет, остальные — числовые данные.
    // Если перепутать цветовое пространство, картинка выцветет
    // или, наоборот, станет пережжённой.
    textures.map.colorSpace = SRGBColorSpace
    textures.normalMap.colorSpace = NoColorSpace
    textures.roughnessMap.colorSpace = NoColorSpace

    for (const texture of Object.values(textures)) {
      texture.wrapS = RepeatWrapping
      texture.wrapT = RepeatWrapping
      texture.repeat.set(repeat, repeat)
      texture.needsUpdate = true
    }
  }, [textures, repeat])

  return textures
}
```

- [ ] **Шаг 2: Написать компонент сферы**

Создать `components/scene/Sphere.tsx`:

```tsx
'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { Vector2, type Group } from 'three'
import { buildSphereBlocks } from '@/lib/sphere-geometry'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { useMaterialTextures } from '@/lib/use-material-textures'

export function Sphere() {
  const groupRef = useRef<Group>(null)
  const quality = useSceneStore((state) => state.quality)
  const textures = useMaterialTextures(
    CONFIG.textures.block,
    CONFIG.textures.blockRepeat
  )
  const normalScale = useMemo(
    () => new Vector2(...CONFIG.textures.normalScale),
    []
  )

  const blocks = useMemo(
    () =>
      buildSphereBlocks({
        rings: quality === 'high' ? CONFIG.sphere.rings : CONFIG.low.rings,
      }),
    [quality]
  )

  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += CONFIG.sphere.spin * delta
  })

  return (
    <group position={[0, CONFIG.sphere.hoverHeight, 0]} rotation={[0, 0, CONFIG.sphere.tilt]}>
      {/* Источник света внутри — именно он подсвечивает щели и окна */}
      <pointLight
        color={CONFIG.coreLight.color}
        intensity={CONFIG.coreLight.intensity}
        distance={CONFIG.coreLight.distance}
      />

      <group ref={groupRef}>
        {blocks.map((block) => (
          <RoundedBox
            key={`${block.ring}-${block.index}`}
            args={block.size}
            radius={CONFIG.sphere.bevel * block.size[2]}
            smoothness={3}
            position={block.position}
            quaternion={block.quaternion}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={textures.map}
              normalMap={textures.normalMap}
              normalScale={normalScale}
              roughnessMap={textures.roughnessMap}
              color={CONFIG.material.color}
              roughness={CONFIG.material.roughness}
              metalness={CONFIG.material.metalness}
              sheen={CONFIG.material.sheen}
              sheenColor={CONFIG.material.sheenColor}
              sheenRoughness={CONFIG.material.sheenRoughness}
              emissive={CONFIG.material.emissive}
              emissiveIntensity={CONFIG.material.emissiveBase}
            />
          </RoundedBox>
        ))}
      </group>
    </group>
  )
}
```

- [ ] **Шаг 3: Подключить сферу вместо заглушки**

В `app/page.tsx` заменить блок `<mesh>...</mesh>` внутри `<Scene>` на:

```tsx
<Sphere />
```

и добавить импорт в начало файла:

```tsx
import { Sphere } from '@/components/scene/Sphere'
```

- [ ] **Шаг 4: Проверить глазами**

Выполнить: `npm run dev`, открыть страницу.
Ожидается: сфера собрана из отдельных блоков со скруглёнными рёбрами, на
поверхности видна крапчатая фактура наста, светятся щели между блоками, есть
шесть симметричных окон (сверху, снизу и по четырём сторонам), сфера медленно
вращается. В консоли нет ошибок.

Если рельеф на блоках выглядит вдавленным вместо выпуклого — в проект попал
файл нормалей варианта `NormalDX` вместо `NormalGL`.

- [ ] **Шаг 5: Коммит**

```bash
git add -A
git commit -m "Добавить сферу из ледяных блоков со светом внутри"
```

---

## Задача 8: Реакция блоков на курсор

**Файлы:**
- Изменить: `components/scene/Sphere.tsx`

**Интерфейсы:**
- Потребляет: `CONFIG.hover`
- Производит: блоки расходятся от курсора и ярче светятся; при уходе курсора
  плавно возвращаются

- [ ] **Шаг 1: Добавить сферу-ловушку и логику отталкивания**

Заменить содержимое `components/scene/Sphere.tsx`:

```tsx
'use client'

import { useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { easing } from 'maath'
import { Vector2, Vector3, type Group, type Mesh, type MeshPhysicalMaterial } from 'three'
import { buildSphereBlocks } from '@/lib/sphere-geometry'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { useMaterialTextures } from '@/lib/use-material-textures'

export function Sphere() {
  const groupRef = useRef<Group>(null)
  const blockRefs = useRef<(Mesh | null)[]>([])
  const quality = useSceneStore((state) => state.quality)
  const textures = useMaterialTextures(
    CONFIG.textures.block,
    CONFIG.textures.blockRepeat
  )
  const normalScale = useMemo(
    () => new Vector2(...CONFIG.textures.normalScale),
    []
  )

  /** Точка под курсором в локальных координатах вращающейся группы */
  const hitLocal = useRef(new Vector3())
  const hovering = useRef(false)

  const blocks = useMemo(
    () =>
      buildSphereBlocks({
        rings: quality === 'high' ? CONFIG.sphere.rings : CONFIG.low.rings,
      }),
    [quality]
  )

  // Заранее посчитанные направления «наружу» для каждого блока
  const directions = useMemo(
    () =>
      blocks.map((block) => {
        const v = new Vector3(...block.position)
        return v.clone().normalize()
      }),
    [blocks]
  )

  const basePositions = useMemo(
    () => blocks.map((block) => new Vector3(...block.position)),
    [blocks]
  )

  const onPointerMove = (event: ThreeEvent<PointerEvent>) => {
    hovering.current = true
    // Переводим точку попадания в систему координат вращающейся группы,
    // иначе след от курсора «уезжал» бы вместе с вращением сферы
    if (groupRef.current) hitLocal.current.copy(groupRef.current.worldToLocal(event.point.clone()))
  }

  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += CONFIG.sphere.spin * delta

    const radiusSquared = CONFIG.hover.radius * CONFIG.hover.radius

    for (let i = 0; i < blocks.length; i++) {
      const mesh = blockRefs.current[i]
      if (!mesh) continue

      let influence = 0
      if (hovering.current) {
        const distanceSquared = basePositions[i].distanceToSquared(hitLocal.current)
        influence = Math.exp(-distanceSquared / radiusSquared)
      }

      const target = basePositions[i]
        .clone()
        .addScaledVector(directions[i], CONFIG.hover.push * influence)

      easing.damp3(mesh.position, target, CONFIG.hover.damping, delta)

      const material = mesh.material as MeshPhysicalMaterial
      const targetGlow =
        CONFIG.material.emissiveBase + CONFIG.material.emissiveHover * influence
      material.emissiveIntensity +=
        (targetGlow - material.emissiveIntensity) * Math.min(1, delta * 8)
    }
  })

  return (
    <group position={[0, CONFIG.sphere.hoverHeight, 0]} rotation={[0, 0, CONFIG.sphere.tilt]}>
      <pointLight
        color={CONFIG.coreLight.color}
        intensity={CONFIG.coreLight.intensity}
        distance={CONFIG.coreLight.distance}
      />

      {/*
        Невидимая сфера-ловушка: курсор проверяется на пересечение только
        с ней, а не с сотней блоков. Это и дешевле, и даёт гладкую точку
        даже когда курсор попадает в щель между блоками.
      */}
      <mesh
        visible={false}
        onPointerMove={onPointerMove}
        onPointerOut={() => {
          hovering.current = false
        }}
      >
        <sphereGeometry args={[CONFIG.sphere.radius + CONFIG.sphere.thickness, 32, 32]} />
        <meshBasicMaterial />
      </mesh>

      <group ref={groupRef}>
        {blocks.map((block, i) => (
          <RoundedBox
            key={`${block.ring}-${block.index}`}
            ref={(mesh: Mesh | null) => {
              blockRefs.current[i] = mesh
            }}
            args={block.size}
            radius={CONFIG.sphere.bevel * block.size[2]}
            smoothness={3}
            position={block.position}
            quaternion={block.quaternion}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={textures.map}
              normalMap={textures.normalMap}
              normalScale={normalScale}
              roughnessMap={textures.roughnessMap}
              color={CONFIG.material.color}
              roughness={CONFIG.material.roughness}
              metalness={CONFIG.material.metalness}
              sheen={CONFIG.material.sheen}
              sheenColor={CONFIG.material.sheenColor}
              sheenRoughness={CONFIG.material.sheenRoughness}
              emissive={CONFIG.material.emissive}
              emissiveIntensity={CONFIG.material.emissiveBase}
            />
          </RoundedBox>
        ))}
      </group>
    </group>
  )
}
```

- [ ] **Шаг 2: Проверить глазами**

Выполнить: `npm run dev`.
Ожидается: при наведении на сферу ближайшие к курсору блоки выезжают наружу и
ярче светятся; при отведении курсора плавно возвращаются; вращение сферы не
сбивает положение «вмятины» от курсора.

- [ ] **Шаг 3: Коммит**

```bash
git add -A
git commit -m "Добавить реакцию блоков сферы на курсор"
```

---

## Задача 9: Земля и деформация снега

**Файлы:**
- Создать: `lib/snow-canvas.ts`, `lib/snow-canvas.test.ts`,
  `components/scene/Terrain.tsx`
- Изменить: `app/page.tsx`

**Интерфейсы:**
- Потребляет: `CONFIG.terrain`
- Производит:
  - `worldToCanvas(x, z, areaSize, resolution): { x: number; y: number } | null`
  - `class SnowCanvas` с методами `stamp(worldX, worldZ, radiusWorld)`,
    `fade()`, `texture: CanvasTexture`
  - `<Terrain />` — деформируемая земля + дальняя плоскость

**Отступление от спецификации:** спека предполагала отдельный файл
`lib/usePointerOnGround.ts`. Проекция курсора на землю — шесть строк, которые
нужны ровно одному компоненту, поэтому они живут прямо в `Terrain.tsx`.
Отдельный файл-обёртка ради шести строк только размазал бы логику.

- [ ] **Шаг 1: Написать падающий тест на пересчёт координат**

Создать `lib/snow-canvas.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { worldToCanvas } from './snow-canvas'

const AREA = 60
const RES = 512

describe('worldToCanvas', () => {
  it('центр области попадает в центр канваса', () => {
    expect(worldToCanvas(0, 0, AREA, RES)).toEqual({ x: 256, y: 256 })
  })

  it('углы области попадают в углы канваса', () => {
    expect(worldToCanvas(-30, -30, AREA, RES)).toEqual({ x: 0, y: 0 })
    expect(worldToCanvas(30, 30, AREA, RES)).toEqual({ x: 512, y: 512 })
  })

  it('точки за пределами области отбрасываются, а не заворачиваются', () => {
    expect(worldToCanvas(31, 0, AREA, RES)).toBeNull()
    expect(worldToCanvas(0, -30.5, AREA, RES)).toBeNull()
    expect(worldToCanvas(1000, 1000, AREA, RES)).toBeNull()
  })

  it('масштаб линеен', () => {
    expect(worldToCanvas(15, 0, AREA, RES)).toEqual({ x: 384, y: 256 })
  })

  it('учитывает другое разрешение', () => {
    expect(worldToCanvas(0, 0, AREA, 256)).toEqual({ x: 128, y: 128 })
  })
})
```

- [ ] **Шаг 2: Запустить тест и убедиться, что он падает**

Выполнить: `npm run test`
Ожидается: FAIL — модуль `./snow-canvas` не найден.

- [ ] **Шаг 3: Реализовать карту снега**

Создать `lib/snow-canvas.ts`:

```ts
import { CanvasTexture, NoColorSpace } from 'three'
import { CONFIG } from './config'

/**
 * Переводит координаты мира в пиксели карты снега.
 * Возвращает null, если точка вне деформируемой площадки —
 * иначе след «завернулся» бы на противоположный край.
 */
export function worldToCanvas(
  x: number,
  z: number,
  areaSize: number,
  resolution: number
): { x: number; y: number } | null {
  const u = (x + areaSize / 2) / areaSize
  const v = (z + areaSize / 2) / areaSize
  if (u < 0 || u > 1 || v < 0 || v > 1) return null
  return { x: u * resolution, y: v * resolution }
}

/**
 * Карта примятого снега: обычный двумерный холст, который читается
 * материалом земли как карта рельефа. Белое — примято, чёрное — целина.
 */
export class SnowCanvas {
  /** Карта смещения: чёрное — целина, белое — примятый снег */
  readonly texture: CanvasTexture
  /** Карта затенения: белое — свет, чёрное — тень внутри следа */
  readonly aoTexture: CanvasTexture

  private readonly context: CanvasRenderingContext2D
  private readonly aoContext: CanvasRenderingContext2D
  private readonly resolution: number
  private readonly areaSize: number

  constructor(resolution: number, areaSize: number) {
    this.resolution = resolution
    this.areaSize = areaSize

    // Карта смещения начинается с чёрного: нетронутый снег
    const displacement = this.createCanvas('#000000')
    this.context = displacement.context
    this.texture = new CanvasTexture(displacement.canvas)

    // Карта затенения начинается с белого: нигде ничего не затенено
    const occlusion = this.createCanvas('#ffffff')
    this.aoContext = occlusion.context
    this.aoTexture = new CanvasTexture(occlusion.canvas)

    // Обе карты хранят числа, а не цвет
    this.texture.colorSpace = NoColorSpace
    this.aoTexture.colorSpace = NoColorSpace
  }

  private createCanvas(fill: string) {
    const canvas = document.createElement('canvas')
    canvas.width = this.resolution
    canvas.height = this.resolution

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Двумерный контекст недоступен')
    context.fillStyle = fill
    context.fillRect(0, 0, this.resolution, this.resolution)

    return { canvas, context }
  }

  /** Оставить мягкий отпечаток в точке мира */
  stamp(worldX: number, worldZ: number, radiusWorld: number): void {
    const point = worldToCanvas(worldX, worldZ, this.areaSize, this.resolution)
    if (!point) return

    const radius = (radiusWorld / this.areaSize) * this.resolution

    // В карту смещения добавляем светлое пятно — вершины просядут вниз
    this.paint(this.context, point, radius, '255,255,255', 0.55)
    // В карту затенения — тёмное: в углублении меньше света
    this.paint(this.aoContext, point, radius, '0,0,0', 0.5)

    this.texture.needsUpdate = true
    this.aoTexture.needsUpdate = true
  }

  private paint(
    context: CanvasRenderingContext2D,
    point: { x: number; y: number },
    radius: number,
    rgb: string,
    alpha: number
  ): void {
    const gradient = context.createRadialGradient(
      point.x,
      point.y,
      0,
      point.x,
      point.y,
      radius
    )
    gradient.addColorStop(0, `rgba(${rgb},${alpha})`)
    gradient.addColorStop(1, `rgba(${rgb},0)`)

    context.globalCompositeOperation = 'source-over'
    context.fillStyle = gradient
    context.beginPath()
    context.arc(point.x, point.y, radius, 0, Math.PI * 2)
    context.fill()
  }

  /** Следы затягиваются: одна карта темнеет, вторая светлеет */
  fade(): void {
    const amount = CONFIG.terrain.snowFade

    this.context.globalCompositeOperation = 'source-over'
    this.context.fillStyle = `rgba(0,0,0,${amount})`
    this.context.fillRect(0, 0, this.resolution, this.resolution)

    this.aoContext.globalCompositeOperation = 'source-over'
    this.aoContext.fillStyle = `rgba(255,255,255,${amount})`
    this.aoContext.fillRect(0, 0, this.resolution, this.resolution)

    this.texture.needsUpdate = true
    this.aoTexture.needsUpdate = true
  }

  dispose(): void {
    this.texture.dispose()
    this.aoTexture.dispose()
  }
}
```

- [ ] **Шаг 4: Запустить тесты и убедиться, что они проходят**

Выполнить: `npm run test`
Ожидается: PASS.

- [ ] **Шаг 5: Написать компонент земли**

Создать `components/scene/Terrain.tsx`:

```tsx
'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { createNoise2D } from 'simplex-noise'
import { Plane, Raycaster, Vector2, Vector3, type PlaneGeometry } from 'three'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { SnowCanvas } from '@/lib/snow-canvas'
import { useMaterialTextures } from '@/lib/use-material-textures'

/** Детерминированный генератор для шума: не Math.random */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function Terrain() {
  const geometryRef = useRef<PlaneGeometry>(null)
  const quality = useSceneStore((state) => state.quality)
  const { camera, pointer } = useThree()

  const segments =
    quality === 'high' ? CONFIG.quality.terrainSegments : CONFIG.low.terrainSegments
  const resolution =
    quality === 'high' ? CONFIG.terrain.snowResolution : CONFIG.low.snowResolution

  const snow = useMemo(
    () => new SnowCanvas(resolution, CONFIG.terrain.areaSize),
    [resolution]
  )

  const textures = useMaterialTextures(
    CONFIG.textures.ground,
    CONFIG.textures.groundRepeat
  )
  const normalScale = useMemo(
    () => new Vector2(...CONFIG.textures.normalScale),
    []
  )

  useEffect(() => () => snow.dispose(), [snow])

  // Пологие холмы. Считаются один раз при монтировании.
  useEffect(() => {
    const geometry = geometryRef.current
    if (!geometry) return

    // aoMap читает второй набор координат текстуры, которого у обычной
    // плоскости нет. Копируем в него основной — иначе затенение следов
    // просто не появится, и молча, без ошибки
    if (!geometry.attributes.uv1) {
      geometry.setAttribute('uv1', geometry.attributes.uv)
    }

    const noise2D = createNoise2D(seededRandom(1337))
    const position = geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const y = position.getY(i)
      const height =
        noise2D(x * CONFIG.terrain.hillScale, y * CONFIG.terrain.hillScale) *
        CONFIG.terrain.hillHeight
      position.setZ(i, height)
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }, [segments])

  const raycaster = useMemo(() => new Raycaster(), [])
  const groundPlane = useMemo(() => new Plane(new Vector3(0, 1, 0), 0), [])
  const hit = useMemo(() => new Vector3(), [])
  const pointerVector = useMemo(() => new Vector2(), [])

  useFrame(() => {
    snow.fade()
    // Проецируем курсор на плоскость земли и оставляем там отпечаток
    pointerVector.set(pointer.x, pointer.y)
    raycaster.setFromCamera(pointerVector, camera)
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      snow.stamp(hit.x, hit.z, CONFIG.terrain.brushRadius)
    }
  })

  return (
    <>
      {/* Деформируемая площадка */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry
          ref={geometryRef}
          args={[CONFIG.terrain.areaSize, CONFIG.terrain.areaSize, segments, segments]}
        />
        <meshStandardMaterial
          map={textures.map}
          normalMap={textures.normalMap}
          normalScale={normalScale}
          roughnessMap={textures.roughnessMap}
          color={CONFIG.terrain.color}
          metalness={0}
          // Карта следов физически опускает вершины: масштаб отрицательный,
          // потому что светлое пятно должно означать вмятину, а не бугор
          displacementMap={snow.texture}
          displacementScale={-CONFIG.terrain.snowDepth}
          // Затенение внутри следа. Вместе с тенью от солнца именно оно
          // делает борозду видимой: подмешать след в normalMap нельзя —
          // в шейдере three.js normalMap и bumpMap взаимоисключающие,
          // а normalMap уже занят фактурой снега
          aoMap={snow.aoTexture}
          aoMapIntensity={1}
        />
      </mesh>

      {/* Дальняя недеформируемая равнина — прячет край площадки в тумане */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[CONFIG.terrain.farSize, CONFIG.terrain.farSize, 1, 1]} />
        <meshStandardMaterial color={CONFIG.terrain.color} roughness={1} />
      </mesh>
    </>
  )
}
```

- [ ] **Шаг 6: Подключить землю**

В `app/page.tsx` добавить импорт:

```tsx
import { Terrain } from '@/components/scene/Terrain'
```

и внутри `<Scene>` перед `<Sphere />` добавить:

```tsx
<Terrain />
```

- [ ] **Шаг 7: Проверить глазами**

Выполнить: `npm run dev`.
Ожидается: под сферой заснеженная равнина с пологими холмами и различимой
фактурой снега; при движении курсора за ним тянется борозда, которая
затемняется внутри и отбрасывает тень, а за несколько секунд затягивается.
Сфера отбрасывает тень на снег. В консоли нет ошибок.

Если борозда видна только силуэтом, без затенения — почти наверняка не создан
второй набор координат текстуры (`uv1`), и `aoMap` молча не применяется.

- [ ] **Шаг 8: Коммит**

```bash
git add -A
git commit -m "Добавить землю с деформацией снега от курсора"
```

---

## Задача 10: Падающий снег и стелющийся туман

**Файлы:**
- Создать: `components/scene/Snowfall.tsx`, `components/scene/GroundFog.tsx`
- Изменить: `app/page.tsx`

**Интерфейсы:**
- Потребляет: `hash01` из `lib/hash.ts`, `CONFIG.snowfall`, `CONFIG.groundFog`
- Производит:
  - `<Snowfall />` — частицы, падающие вокруг камеры
  - `<GroundFog />` — полупрозрачная плоскость с ползущей шумовой текстурой

- [ ] **Шаг 1: Написать компонент снегопада**

Создать `components/scene/Snowfall.tsx`:

```tsx
'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Points as PointsType } from 'three'
import { CONFIG } from '@/lib/config'
import { hash01 } from '@/lib/hash'
import { useSceneStore } from '@/lib/store'

export function Snowfall() {
  const pointsRef = useRef<PointsType>(null)
  const quality = useSceneStore((state) => state.quality)
  const count = quality === 'high' ? CONFIG.snowfall.count : CONFIG.low.snowfallCount

  // Стартовые позиции раскладываются хеш-функцией, а не Math.random:
  // картинка выглядит так же беспорядочно, но воспроизводится
  // один в один при каждой загрузке
  const positions = useMemo(() => {
    const array = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      array[i * 3] = (hash01(i, 1) - 0.5) * CONFIG.snowfall.area
      array[i * 3 + 1] = hash01(i, 2) * CONFIG.snowfall.height
      array[i * 3 + 2] = (hash01(i, 3) - 0.5) * CONFIG.snowfall.area
    }
    return array
  }, [count])

  useFrame((state, delta) => {
    const points = pointsRef.current
    if (!points) return
    const attribute = points.geometry.attributes.position
    const array = attribute.array as Float32Array
    const time = state.clock.elapsedTime

    for (let i = 0; i < count; i++) {
      const speed = 0.5 + hash01(i, 4)
      array[i * 3 + 1] -= CONFIG.snowfall.fallSpeed * speed * delta
      array[i * 3] +=
        Math.sin(time * 0.3 + i) * CONFIG.snowfall.driftSpeed * delta

      if (array[i * 3 + 1] < 0) {
        array[i * 3 + 1] = CONFIG.snowfall.height
        array[i * 3] = (hash01(i, 1) - 0.5) * CONFIG.snowfall.area
      }
    }
    attribute.needsUpdate = true
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        {/* Количество и размер элемента берутся из args — дублировать
            их отдельными пропами нельзя, они конфликтуют между версиями */}
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={CONFIG.snowfall.size}
        sizeAttenuation
        transparent
        opacity={0.75}
        depthWrite={false}
      />
    </points>
  )
}
```

- [ ] **Шаг 2: Написать стелющийся туман**

Создать `components/scene/GroundFog.tsx`:

```tsx
'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createNoise4D } from 'simplex-noise'
import { CanvasTexture, RepeatWrapping } from 'three'
import { CONFIG } from '@/lib/config'
import { hash01 } from '@/lib/hash'

/**
 * Готовит бесшовную шумовую текстуру.
 * Координаты картинки заворачиваются в окружности и подаются
 * в четырёхмерный шум — благодаря этому противоположные края
 * текстуры совпадают, и при бесконечном сползании не видно швов.
 */
function createFogTexture(resolution: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = resolution
  canvas.height = resolution

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Двумерный контекст недоступен')

  let counter = 0
  const noise4D = createNoise4D(() => hash01(counter++))
  const image = context.createImageData(resolution, resolution)

  for (let y = 0; y < resolution; y++) {
    for (let x = 0; x < resolution; x++) {
      const u = (x / resolution) * Math.PI * 2
      const v = (y / resolution) * Math.PI * 2

      // Четыре октавы: крупные клочья плюс мелкая рвань
      let value = 0
      let amplitude = 1
      let scale = 1
      for (let octave = 0; octave < 4; octave++) {
        value +=
          noise4D(
            Math.cos(u) * scale,
            Math.sin(u) * scale,
            Math.cos(v) * scale,
            Math.sin(v) * scale
          ) * amplitude
        amplitude *= 0.5
        scale *= 2
      }

      // Приподнимаем порог, чтобы туман был клочковатым, а не сплошным
      const alpha = Math.max(0, Math.min(1, value * 0.6 + 0.35))
      const i = (y * resolution + x) * 4
      image.data[i] = 255
      image.data[i + 1] = 255
      image.data[i + 2] = 255
      image.data[i + 3] = alpha * 255
    }
  }

  context.putImageData(image, 0, 0)

  const texture = new CanvasTexture(canvas)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.repeat.set(3, 3)
  return texture
}

export function GroundFog() {
  const texture = useMemo(
    () => createFogTexture(CONFIG.groundFog.resolution),
    []
  )
  const offset = useRef(0)

  useEffect(() => () => texture.dispose(), [texture])

  useFrame((_, delta) => {
    offset.current += CONFIG.groundFog.driftSpeed * delta
    texture.offset.set(offset.current, offset.current * 0.6)
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, CONFIG.groundFog.height, 0]}>
      <planeGeometry args={[CONFIG.groundFog.size, CONFIG.groundFog.size, 1, 1]} />
      <meshBasicMaterial
        map={texture}
        color={CONFIG.groundFog.color}
        transparent
        opacity={CONFIG.groundFog.opacity}
        depthWrite={false}
      />
    </mesh>
  )
}
```

- [ ] **Шаг 3: Подключить снегопад и туман**

В `app/page.tsx` добавить импорты:

```tsx
import { Snowfall } from '@/components/scene/Snowfall'
import { GroundFog } from '@/components/scene/GroundFog'
```

и внутри `<Scene>` добавить `<Snowfall />` и `<GroundFog />` после `<Sphere />`.

- [ ] **Шаг 4: Проверить глазами**

Выполнить: `npm run dev`.
Ожидается: медленно падающий снег с боковым дрейфом; частицы не мерцают и не
исчезают пачками; при перезагрузке страницы картина снегопада та же самая; по
земле ползёт клочковатая пелена тумана без видимых стыков текстуры.

- [ ] **Шаг 5: Коммит**

```bash
git add -A
git commit -m "Добавить падающий снег и стелющийся туман"
```

---

## Задача 11: Камера по прогрессу прокрутки

**Файлы:**
- Создать: `components/scene/CameraRig.tsx`
- Изменить: `app/page.tsx`

**Интерфейсы:**
- Потребляет: `CONFIG.camera`, `useSceneStore.getState().progress`
- Производит: `<CameraRig />` — камера едет по кривой, слегка дрожит и
  ведётся за мышью

- [ ] **Шаг 1: Написать компонент камеры**

Создать `components/scene/CameraRig.tsx`:

```tsx
'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CatmullRomCurve3, Vector3 } from 'three'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'

export function CameraRig() {
  const lookAt = useRef(new Vector3())
  const position = useRef(new Vector3())

  const pathCurve = useMemo(
    () =>
      new CatmullRomCurve3(
        CONFIG.camera.positions.map((p) => new Vector3(...p)),
        false,
        'catmullrom',
        0.5
      ),
    []
  )

  const targetCurve = useMemo(
    () =>
      new CatmullRomCurve3(
        CONFIG.camera.targets.map((p) => new Vector3(...p)),
        false,
        'catmullrom',
        0.5
      ),
    []
  )

  useFrame((state) => {
    const progress = useSceneStore.getState().progress
    const time = state.clock.elapsedTime

    pathCurve.getPointAt(Math.min(0.999999, progress), position.current)
    targetCurve.getPointAt(Math.min(0.999999, progress), lookAt.current)

    // Микро-дрожание, чтобы кадр не выглядел мёртвым
    const shake = CONFIG.camera.shake
    position.current.x += Math.sin(time * 0.7) * shake
    position.current.y += Math.sin(time * 0.9 + 1.3) * shake

    // Слабый параллакс: камера ведётся за мышью
    position.current.x += state.pointer.x * CONFIG.camera.parallax
    position.current.y += state.pointer.y * CONFIG.camera.parallax * 0.5

    state.camera.position.copy(position.current)
    state.camera.lookAt(lookAt.current)
  })

  return null
}
```

- [ ] **Шаг 2: Подключить камеру**

В `app/page.tsx` добавить импорт:

```tsx
import { CameraRig } from '@/components/scene/CameraRig'
```

и первым элементом внутри `<Scene>` поставить `<CameraRig />`.

- [ ] **Шаг 3: Проверить глазами**

Выполнить: `npm run dev`.
Ожидается: в начале страницы сфера крупно; по мере прокрутки камера плавно
отъезжает и поднимается, открывая равнину; движение непрерывное, без рывков на
стыках ключевых точек; при движении мыши кадр чуть ведёт.

- [ ] **Шаг 4: Коммит**

```bash
git add -A
git commit -m "Привязать движение камеры к прогрессу прокрутки"
```

---

## Задача 12: Постобработка и глитч-переход

**Файлы:**
- Создать: `components/scene/Effects.tsx`
- Изменить: `app/page.tsx`

**Интерфейсы:**
- Потребляет: `CONFIG.effects`, `useSceneStore` (фаза и качество)
- Производит: `<Effects />` — свечение, глубина резкости, зерно, виньетка;
  на фазе глитча включается `Glitch` с хроматической аберрацией

- [ ] **Шаг 1: Написать компонент эффектов**

Создать `components/scene/Effects.tsx`:

```tsx
'use client'

import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Glitch,
  Noise,
  Vignette,
} from '@react-three/postprocessing'
import { GlitchMode } from 'postprocessing'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'

/**
 * EffectComposer плохо переносит условных детей: он собирает цепочку
 * эффектов один раз и не ожидает получить на месте эффекта false или
 * пустой фрагмент. Поэтому вместо условия внутри composer'а мы
 * собираем два разных composer'а и переключаем их целиком через key —
 * так цепочка эффектов всегда пересобирается честно.
 */
export function Effects() {
  const phase = useSceneStore((state) => state.phase)
  const quality = useSceneStore((state) => state.quality)
  const glitching = phase === 'glitch'

  const glitch = (
    <Glitch
      active={glitching}
      mode={glitching ? GlitchMode.CONSTANT_WILD : GlitchMode.DISABLED}
      delay={[0, 0]}
      duration={[0.15, 0.35]}
      strength={[0.35, 0.8]}
      chromaticAberrationOffset={[0.004, 0.012]}
    />
  )

  if (quality === 'low') {
    return (
      <EffectComposer key="low">
        <Bloom
          intensity={CONFIG.effects.bloomIntensity}
          luminanceThreshold={CONFIG.effects.bloomThreshold}
          luminanceSmoothing={CONFIG.effects.bloomSmoothing}
          mipmapBlur
          resolutionScale={0.5}
        />
        <ChromaticAberration offset={[0.0015, 0.0012]} />
        <Noise opacity={CONFIG.effects.noiseOpacity} />
        <Vignette darkness={CONFIG.effects.vignetteDarkness} offset={0.25} />
        {glitch}
      </EffectComposer>
    )
  }

  return (
    <EffectComposer key="high">
      <Bloom
        intensity={CONFIG.effects.bloomIntensity}
        luminanceThreshold={CONFIG.effects.bloomThreshold}
        luminanceSmoothing={CONFIG.effects.bloomSmoothing}
        mipmapBlur
        resolutionScale={1}
      />
      {/* Глубина резкости — самый дорогой эффект, в лёгком режиме его нет */}
      <DepthOfField
        focusDistance={CONFIG.effects.dofFocusDistance}
        focalLength={CONFIG.effects.dofFocalLength}
        bokehScale={CONFIG.effects.dofBokehScale}
      />
      <ChromaticAberration offset={[0.0015, 0.0012]} />
      <Noise opacity={CONFIG.effects.noiseOpacity} />
      <Vignette darkness={CONFIG.effects.vignetteDarkness} offset={0.25} />
      {glitch}
    </EffectComposer>
  )
}
```

- [ ] **Шаг 2: Подключить эффекты**

В `app/page.tsx` добавить импорт:

```tsx
import { Effects } from '@/components/scene/Effects'
```

и добавить `<Effects />` последним элементом внутри `<Scene>`.

- [ ] **Шаг 3: Проверить глазами**

Выполнить: `npm run dev`.
Ожидается: светящиеся щели дают мягкий ореол, дальние блоки чуть размыты,
в кадре видно лёгкое зерно и затемнение по краям. При прокрутке до самого низа
срабатывает глитч, экран уходит в тёмный цвет, после чего видна заглушка
лендинга. При прокрутке обратно вверх сцена возвращается.

- [ ] **Шаг 4: Коммит**

```bash
git add -A
git commit -m "Добавить постобработку и глитч-переход"
```

---

## Задача 13: Устойчивость: качество, отказы, доступность

**Файлы:**
- Создать: `components/scene/NoWebGL.tsx`, `components/scene/SceneBoundary.tsx`,
  `lib/use-reduced-motion.ts`
- Изменить: `components/scene/Scene.tsx`, `components/scene/Effects.tsx`,
  `components/scene/CameraRig.tsx`, `components/hud/Hud.tsx`, `app/page.tsx`

**Интерфейсы:**
- Производит:
  - `<NoWebGL />` — заглушка, если WebGL недоступен
  - `<SceneBoundary>` — error boundary; при ошибке показывает `<NoWebGL />`
  - `useReducedMotion(): boolean`
  - Автопереключение качества через `PerformanceMonitor`
  - Кнопка ручного переключения качества в HUD

- [ ] **Шаг 1: Написать заглушку без WebGL**

Создать `components/scene/NoWebGL.tsx`:

```tsx
export function NoWebGL() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#0b0e12] px-8 text-center">
      <div className="text-2xl tracking-[0.3em]">CRYO</div>
      <p className="max-w-md text-sm leading-relaxed tracking-widest text-slate-400">
        Трёхмерная сцена не запустилась: браузер не поддерживает WebGL или
        произошла ошибка отрисовки. Прокрутите вниз — весь остальной сайт
        работает как обычно.
      </p>
    </div>
  )
}
```

- [ ] **Шаг 2: Написать error boundary**

Создать `components/scene/SceneBoundary.tsx`:

```tsx
'use client'

import { Component, type ReactNode } from 'react'
import { NoWebGL } from './NoWebGL'

type Props = { children: ReactNode }
type State = { failed: boolean }

/**
 * Ошибка внутри трёхмерной сцены не должна ронять всю страницу:
 * лендинг ниже обязан остаться рабочим.
 */
export class SceneBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Сцена упала:', error)
  }

  render() {
    if (this.state.failed) return <NoWebGL />
    return this.props.children
  }
}
```

- [ ] **Шаг 3: Написать хук уважения к настройкам системы**

Создать `lib/use-reduced-motion.ts`:

```ts
'use client'

import { useEffect, useState } from 'react'

/**
 * Пользователь мог попросить систему уменьшить анимации.
 * Для части людей резкие эффекты вроде глитча вызывают дурноту,
 * поэтому такие эффекты мы обязаны отключать.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return reduced
}
```

- [ ] **Шаг 4: Добавить проверку WebGL и автокачество в сцену**

Заменить `components/scene/Scene.tsx`:

```tsx
'use client'

import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, PerformanceMonitor } from '@react-three/drei'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'
import { Loader } from './Loader'
import { NoWebGL } from './NoWebGL'

/** Есть ли в браузере рабочий WebGL */
function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      canvas.getContext('webgl2') ??
        canvas.getContext('webgl') ??
        canvas.getContext('experimental-webgl')
    )
  } catch {
    return false
  }
}

export function Scene({ children }: { children?: ReactNode }) {
  const phase = useSceneStore((state) => state.phase)
  const quality = useSceneStore((state) => state.quality)
  const setQuality = useSceneStore((state) => state.setQuality)
  const shadows = quality === 'high' ? CONFIG.quality.shadows : CONFIG.low.shadows
  const [supported, setSupported] = useState<boolean | null>(null)

  useEffect(() => {
    setSupported(detectWebGL())
    // На телефонах и планшетах сразу включаем облегчённый режим:
    // ждать, пока счётчик кадров сам это заметит, — значит показать
    // человеку несколько секунд тормозов
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches
    if (coarsePointer || window.innerWidth < 768) setQuality('low')
  }, [setQuality])

  // На сервере и до проверки ничего не рисуем, чтобы разметка совпала
  if (supported === null) return null
  if (!supported) return <NoWebGL />

  return (
    <Canvas
      frameloop={phase === 'landing' ? 'never' : 'always'}
      dpr={quality === 'high' ? CONFIG.quality.dprHigh : CONFIG.quality.dprLow}
      camera={{ fov: CONFIG.camera.fov, position: CONFIG.camera.positions[0], near: 0.1, far: 600 }}
      gl={{ antialias: true }}
      shadows={shadows ? 'soft' : false}
    >
      {/* Следит за частотой кадров и сам понижает качество на слабой машине */}
      <PerformanceMonitor
        onDecline={() => setQuality('low')}
        onIncline={() => setQuality('high')}
      />

      <color attach="background" args={[CONFIG.fog.color]} />
      <fogExp2 attach="fog" args={[CONFIG.fog.color, CONFIG.fog.density]} />

      <Suspense fallback={<Loader />}>
        {/* Панорама снежного поля задаёт весь свет и отражения.
            Файл локальный: его кладёт `npm run assets` */}
        <Environment files={CONFIG.textures.hdri} environmentIntensity={0.55} />
        <ambientLight intensity={0.25} />
        {/* Солнце стоит низко и отбрасывает тени — без теней
            следы на снегу почти не читаются */}
        <directionalLight
          position={CONFIG.sun.position}
          intensity={CONFIG.sun.intensity}
          color={CONFIG.sun.color}
          castShadow={shadows}
          shadow-mapSize={[CONFIG.sun.shadowMapSize, CONFIG.sun.shadowMapSize]}
          shadow-camera-left={-CONFIG.sun.shadowArea}
          shadow-camera-right={CONFIG.sun.shadowArea}
          shadow-camera-top={CONFIG.sun.shadowArea}
          shadow-camera-bottom={-CONFIG.sun.shadowArea}
          shadow-camera-far={80}
          shadow-bias={-0.0008}
        />
        {children}
      </Suspense>
    </Canvas>
  )
}
```

- [ ] **Шаг 5: Отключить глитч при уменьшенных анимациях**

В `components/scene/Effects.tsx` добавить импорт:

```tsx
import { useReducedMotion } from '@/lib/use-reduced-motion'
```

внутри компонента заменить строку с `glitching` на:

```tsx
const reducedMotion = useReducedMotion()
const glitching = phase === 'glitch' && !reducedMotion
```

- [ ] **Шаг 6: Отключить дрожание камеры при уменьшенных анимациях**

В `components/scene/CameraRig.tsx` добавить импорт:

```tsx
import { useReducedMotion } from '@/lib/use-reduced-motion'
```

внутри компонента добавить перед `useFrame`:

```tsx
const reducedMotion = useReducedMotion()
```

и заменить строку с вычислением `shake` на:

```tsx
const shake = reducedMotion ? 0 : CONFIG.camera.shake
```

- [ ] **Шаг 7: Добавить в HUD ручной тумблер качества**

В `components/hud/Hud.tsx` добавить импорт:

```tsx
import { CONFIG } from '@/lib/config'
```

(если уже импортирован — оставить как есть) и вставить перед закрывающим
`</>` в разметке:

```tsx
<button
  type="button"
  onClick={() => {
    const store = useSceneStore.getState()
    store.setQuality(store.quality === 'high' ? 'low' : 'high')
  }}
  className="absolute bottom-6 right-6 rounded border border-slate-100/20 px-3 py-2 text-[10px] uppercase tracking-[0.2em] text-slate-100/70 transition hover:border-slate-100/50 hover:text-slate-100 sm:bottom-10 sm:right-10"
>
  Качество: {useSceneStore((state) => state.quality) === 'high' ? 'высокое' : 'низкое'}
</button>
```

Примечание: чтобы хук `useSceneStore` можно было вызвать в разметке, вынесите
его в начало компонента:

```tsx
const quality = useSceneStore((state) => state.quality)
```

и используйте переменную `quality` внутри кнопки.

- [ ] **Шаг 8: Обернуть сцену в error boundary**

В `app/page.tsx` добавить импорт:

```tsx
import { SceneBoundary } from '@/components/scene/SceneBoundary'
```

и обернуть `<Scene>...</Scene>` в `<SceneBoundary>...</SceneBoundary>`.

- [ ] **Шаг 9: Проверить**

Выполнить: `npm run build` — сборка должна пройти без ошибок.
Затем `npm run dev` и проверить:
- кнопка «Качество» переключает режим: пропадает размытие дальнего плана,
  выключаются тени, подгружаются карты 1K вместо 2K;
- в системных настройках включить «уменьшить движение» — глитч не срабатывает,
  камера не дрожит.

- [ ] **Шаг 10: Коммит**

```bash
git add -A
git commit -m "Добавить автокачество, запасной вариант без WebGL и уважение к настройкам движения"
```

---

## Задача 14: Лендинг после глитча

**Файлы:**
- Создать: `PRODUCT.md`, `components/landing/HowSphere.tsx`,
  `components/landing/HowSnow.tsx`, `components/landing/HowLight.tsx`,
  `components/landing/HowScroll.tsx`, `components/landing/Footer.tsx`
- Изменить: `app/page.tsx`

**Интерфейсы:**
- Потребляет: `CONFIG.brand`
- Производит: четыре секции-объяснения и футер; все компоненты экспортируются
  именованными экспортами с именами, совпадающими с именами файлов

**ОБЯЗАТЕЛЬНОЕ ТРЕБОВАНИЕ: дизайн этих секций делается через скилл
`impeccable`, а не вёрсткой «на глазок».**

Причина, по которой это вынесено в жёсткое требование: лендинг — единственная
часть проекта без трёхмерной картинки. Здесь не на что опереться, кроме
типографики, ритма и воздуха, а увидит его зритель последним. Секции, свёрстанные
наспех, обесценят всю сцену перед ними.

В отличие от остальных задач плана, готового кода компонентов здесь **нет
намеренно**: композицию, сетку, ритм и типографику определяет скилл. Заданы
только содержание, ограничения и приёмка.

- [ ] **Шаг 1: Создать PRODUCT.md**

Скилл `impeccable` при запуске ищет в корне проекта файл `PRODUCT.md` с
описанием продукта и аудитории. Без него он остановится и потребует пройти
интерактивную настройку. Чтобы не упереться в это на ровном месте, создаём файл
заранее.

Создать `PRODUCT.md`:

```markdown
# CRYO

**register:** brand

## Что это

Демонстрационный сайт из YouTube-ролика о том, как собрать «вау»-визуал в
браузере минимальными силами. Одна страница: трёхмерная ледяная сфера, которая
реагирует на курсор, и объяснение того, как она устроена.

Сайт ничего не продаёт и никуда не ведёт. Его единственная задача — чтобы
человек, посмотревший ролик, открыл ссылку, покрутил сцену и понял, что такое
он в состоянии повторить сам.

## Аудитория

Зрители ролика: люди, которые собирают сайты с помощью нейросетей. Как правило
не программисты. Слова «шейдер», «меш», «буфер» им ничего не говорят и вызывают
ощущение «это не для меня». При этом у них есть вкус: они отличают дорогую
картинку от дешёвой и хотят делать дорогую.

## Тон

Спокойный, точный, без придыхания. Мы объясняем фокус, а не продаём чудо.
Каждое утверждение конкретно: не «продвинутая графика», а «сто блоков, которые
раскладывает функция из двадцати строк».

Никакого делового жаргона, никаких «решений», «экосистем» и «синергий».
Обращение на «вы», но без официоза.

## Анти-референсы

- Типовые SaaS-лендинги: три одинаковые карточки с иконками, «Начать бесплатно»,
  логотипы несуществующих клиентов.
- Криптовалютная и «ИИ-стартаповая» эстетика: неон на чёрном, свечение вокруг
  всего, шрифты с засечками из будущего.
- Тексты, которые ничего не сообщают: «мы объединяем технологии и творчество».
- Раздел «Возможности» с галочками.

## Принципы

1. Одна секция — одна мысль. Если мысль не формулируется одним предложением,
   секция не нужна.
2. Объяснять через то, что человек только что видел своими глазами, а не через
   абстракции.
3. Признавать простоту приёма. Ценность демо в том, что фокус повторим, а не в
   том, что он сложен.
4. Визуально страница продолжает сцену. Стык глитча и первой секции не должен
   читаться как переход на другой сайт.
```

- [ ] **Шаг 2: Запустить скилл impeccable**

Вызвать скилл `impeccable` с командой `craft` и следующим заданием:

> Четыре секции лендинга плюс футер для проекта CRYO — они открываются после
> глитч-перехода из трёхмерной сцены и объясняют, как эта сцена устроена.
> Файлы: `components/landing/HowSphere.tsx`, `HowSnow.tsx`, `HowLight.tsx`,
> `HowScroll.tsx`, `Footer.tsx`. Стек: Next.js, React, Tailwind CSS. Шрифт
> IBM Plex Mono уже подключён через переменную `--font-mono`, фон страницы
> `#0b0e12`. Содержание секций строго по таблице ниже, придумывать своё не нужно.

Содержание секций (из раздела 9 спецификации):

| Файл | Секция | О чём | Ключевая мысль |
|---|---|---|---|
| `HowSphere.tsx` | Сфера собрана кодом | Блоки раскладываются по кольцам, число блоков в кольце пропорционально длине окружности, каждый второй ряд сдвинут на полкирпича. Окна прожигаются в шести симметричных направлениях. | Ни одной готовой 3D-модели: форма — это функция, а не файл. Меняете число колец, получаете другую сферу. |
| `HowSnow.tsx` | Снег помнит курсор | Обычный двумерный холст, тот же, на котором рисуют графики. Под курсором рисуется белое пятно, всё полотно каждый кадр чуть темнеет. Материал земли читает эту картинку как карту рельефа. | Самый эффектный элемент сцены сделан инструментом, который знает любой фронтендер. Ноль шейдеров. |
| `HowLight.tsx` | Дорого выглядит свет, а не материал | Скруглённые рёбра собирают свет в яркую линию, источник стоит внутри сферы, края светятся сильнее центра, яркое расплывается ореолом, дальний план размыт. | Ощущение дороговизны создаёт освещение и оптика. Прозрачного «стекла» здесь нет вообще. |
| `HowScroll.tsx` | Всё живёт от одного числа | Прокрутка страницы превращается в число от 0 до 1. Оно двигает камеру, оно же запускает глитч. Холст прилипает к верху окна, поэтому кажется, что страница стоит на месте. | Переход, который зритель только что пережил, — это одна переменная, а не сложная механика. |
| `Footer.tsx` | Футер | Название проекта, год, пометка «демо для ролика о вайбкодинге». | Ничего не продаём: ссылок на покупку и призывов к действию нет. |

Ограничения, которые нужно передать скиллу вместе с заданием:

- палитра холодная, продолжает сцену; фон `#0b0e12`; чёрный и белый в чистом
  виде не использовать;
- шрифт только IBM Plex Mono — он уже подключён, второй шрифт не добавлять;
- **никаких одинаковых карточек** с иконкой и заголовком, повторённых четыре
  раза: секции должны отличаться композицией друг от друга;
- запрещены цветные полосы слева у блоков, градиентный текст, шаблон «огромная
  цифра и мелкая подпись», стеклянные размытые панели;
- никаких кнопок «узнать больше» и призывов к действию;
- тексты на русском, без англицизмов там, где есть русское слово; без тире вида
  «—» в роли разделителя мысли (по требованию скилла);
- ширина строки текста не больше 75 символов;
- вёрстка обязана работать на узком экране без горизонтальной прокрутки.

- [ ] **Шаг 3: Проверить результат по списку запретов**

Пройти по получившимся файлам и убедиться, что в них нет:
- четырёх одинаковых по структуре блоков подряд;
- `border-left` или `border-right` толще 1px в роли цветного акцента;
- `background-clip: text` вместе с градиентом;
- вложенных карточек;
- `#000` или `#fff` в чистом виде;
- текстов, дублирующих заголовок секции.

Если что-то из списка найдено — вернуть скиллу на переделку с указанием
конкретного нарушения, а не править вручную.

- [ ] **Шаг 4: Подключить секции**

В `app/page.tsx` заменить секцию-заглушку лендинга на:

```tsx
<div className="relative bg-[#0b0e12]">
  <HowSphere />
  <HowSnow />
  <HowLight />
  <HowScroll />
  <Footer />
</div>
```

и добавить импорты:

```tsx
import { HowSphere } from '@/components/landing/HowSphere'
import { HowSnow } from '@/components/landing/HowSnow'
import { HowLight } from '@/components/landing/HowLight'
import { HowScroll } from '@/components/landing/HowScroll'
import { Footer } from '@/components/landing/Footer'
```

- [ ] **Шаг 5: Проверить глазами**

Выполнить: `npm run dev`.
Ожидается:
- стык глитча и первой секции не читается как переход на другой сайт: та же
  палитра, тот же шрифт;
- четыре секции отличаются друг от друга композицией, а не только текстом;
- на ширине окна 375px нет горизонтальной прокрутки и налезающего текста;
- прокрутка от самого верха до футера идёт непрерывно, без рывков.

- [ ] **Шаг 6: Коммит**

```bash
git add -A
git commit -m "Добавить секции лендинга с объяснением устройства демо"
```

---

## Задача 15: Итоговая проверка и бонусный документ

**Файлы:**
- Создать: `docs/how-igloo-inc-works.md`, `README.md`

**Интерфейсы:**
- Производит: разбор оригинала для зрителей и инструкция запуска

- [ ] **Шаг 1: Прогнать все тесты**

Выполнить: `npm run test`
Ожидается: PASS, все файлы тестов.

- [ ] **Шаг 2: Собрать проект**

Выполнить: `npm run build`
Ожидается: сборка без ошибок и без предупреждений TypeScript.

- [ ] **Шаг 3: Снять контрольные кадры через Playwright**

Запустить `npm run dev`, затем через Playwright открыть `http://localhost:3000`
и снять снимки экрана на четырёх позициях прокрутки, каждый раз выполняя
`window.scrollTo(0, document.body.scrollHeight * k)` для `k` = 0, 0.15, 0.3,
0.45, после чего собрать сообщения консоли.

Ожидается: на снимках видны, соответственно, крупный план сферы, средний план,
общий план, глитч; в консоли нет ошибок и предупреждений three.js.

- [ ] **Шаг 4: Написать README**

Создать `README.md`:

```markdown
# CRYO

Демо WebGL-лендинга для ролика о вайбкодинге: парящая ледяная сфера из блоков
над заснеженной равниной, деформация снега курсором, глитч-переход в обычный
лендинг.

## Запуск

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # сборка
npm run test     # тесты чистых функций
```

## Где что менять

Все настройки сцены — в одном файле `lib/config.ts`: размер и количество блоков,
пресет и размер окон, параметры материала, глубина следа на снегу, ключевые
точки пролёта камеры, сила эффектов.

## Документы

- `docs/superpowers/specs/2026-07-31-frozen-sphere-landing-design.md` — дизайн
- `docs/superpowers/plans/2026-07-31-frozen-sphere-landing.md` — план работ
- `docs/how-igloo-inc-works.md` — разбор оригинала igloo.inc
```

- [ ] **Шаг 5: Написать бонусный разбор оригинала**

Создать `docs/how-igloo-inc-works.md`, объём 2000–3000 слов. Каждый термин
объясняется при первом употреблении: читатель не знает, что такое меш, шейдер
или Houdini. **Все фактические данные для документа приведены ниже — они взяты
из разбора настоящего бандла igloo.inc и из README проекта SNOWFLOW. Ничего
доизмышлять не нужно; если какого-то факта нет в списке, его не должно быть и в
тексте.** Разделы:

1. **Что за сайт** — igloo.inc, Site of the Year и Developer Site of the Year на
   Awwwards 2024, студия Abeto совместно с агентством Bureaux.
2. **Из чего состоит 3D в браузере** — объекты, материалы, свет, камера,
   шейдеры; аналогии из фотографии.
3. **Почему картинка выглядит дорого** — разбор по слоям: фаски на рёбрах, свет
   изнутри постройки, свечение по контуру, ореолы вокруг ярких мест, глубина
   резкости, почти обесцвеченная палитра, туман, зерно. Ключевой вывод: дорогой
   вид даёт свет и оптика, а не сложность материала. В самом иглу прозрачности
   нет — сквозь блоки ничего не видно.
4. **Откуда берутся «модельки с преломлениями»** — что такое пропускание и
   преломление, почему честное преломление дорого (сцену приходится
   перерисовывать в отдельный буфер), где оно реально используется у них —
   ледяные кристаллы внутри кубов, а не в главной сцене.
5. **Секрет скорости** — фактические данные из их бандла: точка входа 16 КБ
   (5.9 КБ сжатой), основной 3D-чанк 1.45 МБ (423 КБ сжатый), геометрия в
   формате Draco (`igloo.drc`, `mountain.drc`, `smoke_trail.drc`), текстуры в
   KTX2 (`ground_color.ktx2` — 625 КБ на весь ландшафт), шрифт и иконки
   интерфейса как текстуры (`IBMPlexMono-Medium-datatexture.ktx2`,
   `ui/logo-datatexture.ktx2`), четыре фоновых потока для распаковки
   (`audioworker`, `bitmapworker`, `exrworker`, `msdfworker`), звук из
   отдельных сэмплов (`beeps.ogg`, `wind.ogg`, `shard.ogg`).
6. **Что такое Houdini** — программа для процедурной графики и симуляций;
   зачем нужна: симуляция дыма считается заранее и запекается в файл, который
   браузер просто проигрывает.
7. **Честная таблица трудоёмкости** — три колонки: «за вечер» (фаски, свет
   изнутри, bloom, глубина резкости, скролл-камера), «за неделю» (процедурная
   геометрия, деформация поверхности, звуковой слой, пайплайн сжатия), «не без
   3D-художника» (симуляции в Houdini, авторские модели, объёмный дым).
8. **Чек-лист из десяти приёмов**, поднимающих любой WebGL-сайт.
9. **Отдельный блок про SNOWFLOW** — чтобы зритель не решил, будто такой
   результат получается из промпта в одну строку: Babylon.js + WebGPU +
   рукописный WGSL, техзадание на 3000 слов, около 9 часов и 4 млн токенов,
   требуется дискретная видеокарта, запасного варианта для старых браузеров
   нет принципиально, автор — профессиональный графический программист.
   Ссылка: https://github.com/Noniv/snowflow_demo

- [ ] **Шаг 6: Коммит**

```bash
git add -A
git commit -m "Добавить README и разбор оригинала igloo.inc"
```

---

## Порядок съёмки ролика

Задачи специально нарезаны так, чтобы после каждой на экране был видимый
результат — можно останавливаться и снимать:

| После задачи | Что появляется в кадре |
|---|---|
| 3 | Одна команда — и все текстуры с панорамой неба на месте |
| 6 | Пустая ледяная сцена, надписи по углам, прокрутка гасит текст |
| 7 | Сфера собирается из блоков, видны окна, свет изнутри и фактура наста |
| 8 | Блоки разбегаются от курсора |
| 9 | Курсор чертит борозду в снегу, она отбрасывает тень |
| 10 | Падающий снег и ползущий по земле туман |
| 11 | Камера отъезжает при прокрутке |
| 12 | Свечение, размытие, глитч-переход |
| 14 | Полный путь: сцена → глитч → объяснение того, как это сделано |
