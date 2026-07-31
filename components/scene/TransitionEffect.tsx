'use client'

import { forwardRef, useMemo } from 'react'
import { Effect, EffectAttribute } from 'postprocessing'
import { Color, Uniform, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { CONFIG } from '@/lib/config'
import { useSceneStore } from '@/lib/store'

/*
 * Переход в лендинг.
 *
 * Здесь единственный самописный шейдер во всём проекте, и он нужен:
 * ни радиальное размытие, ни рваную границу заливки готовыми эффектами
 * не собрать. Готовый «глитч» рвёт кадр на прямоугольники и читается
 * как потеря телесигнала, а размытие средствами CSS размывает кадр
 * равномерно, тогда как нужно — лучами от центра.
 *
 * Шейдер делает две вещи:
 *
 * 1. Радиальное размытие. Кадр читается несколько раз, каждый следующий
 *    чуть ближе к центру, и всё складывается. Получается смаз лучами
 *    от середины к краям, как при резком наезде камеры.
 *
 * 2. Заливка снизу. Её граница не прямая: она наклонена и изломана
 *    шумом, поэтому ползёт вверх не линейкой, а рваным облаком.
 */
const fragmentShader = /* glsl */ `
  uniform float uProgress;
  uniform float uBlur;
  uniform float uTilt;
  uniform float uCloud;
  uniform float uSoftness;
  uniform vec3 uFill;

  // Дешёвый плавный шум: хватает, чтобы сломать прямую границу
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    /*
     * Пока переход не начался, кадр отдаётся как есть.
     *
     * Кадров это, вопреки ожиданию, не экономит: замеры показали, что
     * эффект стоит около пяти миллисекунд не из-за вычислений, а из-за
     * самого лишнего прохода по всему экрану, который библиотека делает
     * ради доступа к готовому кадру. Строчка остаётся как честный
     * ранний выход, но рассчитывать на неё в бюджете нельзя.
     */
    if (uProgress < 0.0005) {
      outputColor = inputColor;
      return;
    }

    vec4 color = inputColor;

    if (uBlur > 0.001) {
      vec2 toCenter = uv - vec2(0.5);
      vec4 sum = vec4(0.0);
      float total = 0.0;

      for (int i = 0; i < 14; i++) {
        float step = float(i) / 13.0;
        // Ближе к краю кадра лучи длиннее: центр остаётся читаемым
        float scale = 1.0 - uBlur * step * length(toCenter) * 2.0;
        float weight = 1.0 - step * 0.5;
        sum += texture2D(inputBuffer, vec2(0.5) + toCenter * scale) * weight;
        total += weight;
      }

      color = sum / total;
    }

    /*
     * Заливка поднимается снизу. У каждой точки есть своя «высота от
     * низа кадра», к которой добавляется наклон и два слоя шума: из-за
     * них граница идёт не линейкой, а рваным краем облака.
     */
    // В координатах кадра ноль по вертикали приходится на низ,
    // поэтому высота от нижнего края — это сама uv.y
    float heightFromBottom = uv.y;
    float edge =
      uv.x * uTilt +
      (noise(uv * 3.0) - 0.5) * uCloud +
      (noise(uv * 9.0) - 0.5) * uCloud * 0.4;

    /*
     * Уровень идёт с запасом по обе стороны кадра: при нуле заливки
     * не видно совсем, при единице она закрывает экран целиком вместе
     * со всем разбросом наклона и шума.
     */
    float level = uProgress * 2.0 - 0.5;
    float mask =
      1.0 - smoothstep(level - uSoftness, level + uSoftness, heightFromBottom + edge);

    outputColor = mix(color, vec4(uFill, 1.0), clamp(mask, 0.0, 1.0));
  }
`

class TransitionEffectImpl extends Effect {
  constructor() {
    super('TransitionEffect', fragmentShader, {
      // Эффект читает соседние пиксели кадра, поэтому ему нужен
      // доступ к буферу целиком
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform<number | Color>>([
        ['uProgress', new Uniform(0)],
        ['uBlur', new Uniform(0)],
        ['uTilt', new Uniform(CONFIG.transition.tilt)],
        ['uCloud', new Uniform(CONFIG.transition.cloud)],
        ['uSoftness', new Uniform(CONFIG.transition.softness)],
        ['uFill', new Uniform(new Color(CONFIG.transition.color))],
      ]),
    })
  }

  update(_renderer: WebGLRenderer, _inputBuffer: WebGLRenderTarget, delta: number) {
    const { progress } = useSceneStore.getState()
    const { glitchStart, landingStart } = CONFIG.phases

    // Насколько далеко зашёл переход
    const target = Math.min(
      1,
      Math.max(0, (progress - glitchStart) / (landingStart - glitchStart))
    )

    const progressUniform = this.uniforms.get('uProgress') as Uniform<number>
    const blurUniform = this.uniforms.get('uBlur') as Uniform<number>

    // Подтягиваем плавно: на рывке колеса кадр не должен прыгать
    const smooth = Math.min(1, delta * 10)
    progressUniform.value += (target - progressUniform.value) * smooth

    /*
     * Размытие набирает силу в первой половине перехода и спадает во
     * второй: к моменту, когда заливка закрыла кадр, размывать уже
     * нечего, а лишняя работа стоит кадров.
     */
    const blurCurve = Math.sin(Math.min(1, target * 1.15) * Math.PI)
    const blurTarget = blurCurve * CONFIG.transition.blur
    blurUniform.value += (blurTarget - blurUniform.value) * smooth
  }
}

export const TransitionEffect = forwardRef<TransitionEffectImpl>(
  function TransitionEffect(_props, ref) {
    const effect = useMemo(() => new TransitionEffectImpl(), [])
    return <primitive ref={ref} object={effect} dispose={null} />
  }
)
