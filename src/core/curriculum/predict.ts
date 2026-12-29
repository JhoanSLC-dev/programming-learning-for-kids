import type { Lesson, PrimmConfig } from './schema'

const SUMS_UP = /^(las dos cosas|ambas|todas las anteriores)/i

export type PredictOption = PrimmConfig['predict']['options'][number]

/**
 * Opciones de «Adivina» mezcladas con un orden fijo por lección: la respuesta correcta no cae
 * siempre en la A y volver a la lección muestra el mismo orden.
 */
export function predictOptions(lesson: Pick<Lesson, 'id' | 'primm'>): PredictOption[] {
  const out = [...(lesson.primm?.predict.options ?? [])]
  let seed = 2166136261
  for (const ch of lesson.id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619)
  for (let i = out.length - 1; i > 0; i--) {
    // mulberry32: un paso de azar reproducible
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const j = ((t ^ (t >>> 14)) >>> 0) % (i + 1)
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  // «Las dos cosas» solo se entiende después de leer las demás: va al final.
  return [...out.filter((o) => !SUMS_UP.test(o.label)), ...out.filter((o) => SUMS_UP.test(o.label))]
}
