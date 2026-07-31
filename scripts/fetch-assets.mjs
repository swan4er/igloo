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
  // Нормалям нужно качество выше среднего: в них цвет пикселя означает
  // направление наклона, и грубое сжатие даёт рябь на освещении
  { suffix: 'NormalGL', out: 'normal', quality: 90 },
  // Шероховатость — одно число на пиксель, а в исходном JPG оно записано
  // трижды, по разу на канал. Переводим в оттенки серого: картинка та же,
  // вес втрое меньше. three.js читает такую карту из зелёного канала,
  // а у серого изображения все каналы равны, так что всё сходится
  { suffix: 'Roughness', out: 'roughness', quality: 80, grayscale: true },
]

const RESOLUTIONS = ['2K', '1K']

// Панорама берётся в 1K: она задаёт свет и отражения на матовом снегу,
// а фоном не показывается. Разницы между 1K и 2K не видно, а вес втрое ниже
const HDRI = {
  name: 'snow-field',
  url: 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/snow_field_1k.hdr',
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
    await download(`https://ambientcg.com/get?file=${archiveName}`, archivePath)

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
      const image = sharp(entry.getData())
      if (map.grayscale) image.grayscale()
      await image.webp({ quality: map.quality }).toFile(target)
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
