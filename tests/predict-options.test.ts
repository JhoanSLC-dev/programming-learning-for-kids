import { describe, expect, it } from 'vitest'
import { predictOptions } from '@/core/curriculum/predict'
import { STAGES } from '@/data/stages'

const lessons = STAGES.flatMap((s) => s.lessons).filter((l) => l.primm)

describe('opciones de Adivina', () => {
  it('conserva todas las opciones y el orden no cambia entre visitas', () => {
    for (const l of lessons) {
      expect(predictOptions(l).map((o) => o.id).sort()).toEqual(l.primm!.predict.options.map((o) => o.id).sort())
      expect(predictOptions(l)).toEqual(predictOptions(l))
    }
  })
  it('la respuesta correcta no se adivina por su posición', () => {
    const at = [0, 0, 0, 0]
    for (const l of lessons) at[predictOptions(l).findIndex((o) => o.id === l.primm!.predict.answerId)]!++
    for (const n of at.slice(0, 3)) expect(n / lessons.length).toBeGreaterThan(0.2)
    expect(Math.max(...at) / lessons.length).toBeLessThan(0.5)
  })
})
