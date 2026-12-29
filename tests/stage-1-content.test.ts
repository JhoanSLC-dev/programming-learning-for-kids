import { describe, expect, it } from 'vitest'
import { STAGE_1 } from '@/data/stages/stage-1-pseint'
import { evaluateCriteria } from '@/core/curriculum/evaluate'
import { runEngine } from '@/core/engines'
import { parse } from '@/core/engines/pseint'
import { S, fillSnippet } from '@/data/stages/pseint-snippets'
import type { Lesson, Snippet } from '@/core/curriculum/schema'
import { SOLUTIONS } from './fixtures/stage-1-solutions'

/** Ejecuta como lo haría el taller: entradas del primer io-case para la ejecución "visible". */
function evaluate(lesson: Lesson, code: string): string[] {
  // La ejecución "visible" usa el caso de prueba con más entradas (como si el alumno respondiera todo).
  const inputs = lesson.criteria
    .flatMap((c) => c.checks)
    .flatMap((k) => (k.kind === 'io-case' ? [k.inputs] : []))
    .reduce<string[]>((a, b) => (b.length > a.length ? b : a), [])
  const robot = lesson.robot ?? null
  const result = runEngine(lesson.engine, code, { inputs, robot })
  return evaluateCriteria(lesson.criteria, { code, result, runWith: (i) => runEngine(lesson.engine, code, { inputs: i, robot }) })
}
const ids = (l: Lesson): string[] => l.criteria.map((c) => c.id)

describe('contenido de la Etapa 1', () => {
  it('tiene al menos 25 lecciones base, 3 de depuración, prácticas extra y un Jefe al final', () => {
    expect(STAGE_1.lessons.filter((l) => l.kind !== 'extra').length).toBeGreaterThanOrEqual(25)
    expect(STAGE_1.lessons.filter((l) => l.kind === 'extra').length).toBeGreaterThanOrEqual(STAGE_1.modules!.length)
    expect(STAGE_1.lessons.filter((l) => l.kind === 'debug').length).toBeGreaterThanOrEqual(3)
    expect(STAGE_1.lessons.at(-1)?.kind).toBe('boss')
  })

  it.each(STAGE_1.lessons.map((l) => [l.id, l] as const))('%s: la solución de referencia cumple todos los criterios base', (id, lesson) => {
    const sol = SOLUTIONS[id]
    expect(sol, 'falta solución de referencia').toBeDefined()
    expect(evaluate(lesson, sol!)).toEqual(ids(lesson))
  })

  it.each(STAGE_1.lessons.filter((l) => l.kind === 'debug').map((l) => [l.id, l] as const))('%s: el código roto falla al menos un criterio', (_, lesson) => {
    const starter = lesson.scaffolding.starters[lesson.scaffolding.default]!
    expect(evaluate(lesson, starter).length).toBeLessThan(lesson.criteria.length)
  })

  it('los códigos iniciales "completar" tienen huecos ___ y los demás compilan', () => {
    for (const l of STAGE_1.lessons) {
      const { completar, modificar } = l.scaffolding.starters
      if (completar !== undefined) expect(completar, l.id).toContain('___')
      if (modificar !== undefined && l.kind !== 'debug') expect(runEngine(l.engine, modificar, { inputs: ['5', '5', '5'], robot: l.robot ?? null }).error?.code ?? '', l.id).not.toMatch(/falta|sin-cerrar|desconocid/)
    }
  })

  it('cada lección abre con tarjetas "Aprende primero"', () => {
    for (const l of STAGE_1.lessons) expect(l.conceptCards?.length ?? 0, l.id).toBeGreaterThanOrEqual(1)
  })

  it('los ejemplos de las tarjetas son PSeInt válido', () => {
    for (const l of STAGE_1.lessons)
      for (const card of l.conceptCards ?? []) {
        const code = card.example?.code
        if (!code) continue
        const program = /^\s*(Algoritmo|SubProceso)\b/m.test(code) ? code : `Algoritmo Ejemplo\n${code}\nFinAlgoritmo`
        expect(() => parse(program), `${l.id}: ${card.title}`).not.toThrow()
      }
  })

  it('El misterio de las comillas distingue "nombre" con comillas de nombre sin comillas', () => {
    const cards = STAGE_1.lessons.find((l) => l.id === 'p1-comillas')!.conceptCards!
    expect(cards.some((c) => c.example?.code.includes('Escribir "nombre"') && c.example.code.includes('Escribir nombre'))).toBe(true)
  })

  it('los bloques en 5 temas cubren la etapa en orden', () => {
    expect(STAGE_1.modules?.map((m) => m.title)).toEqual(['Primeras palabras', 'Cajas de memoria', 'Tomar decisiones', 'Repetir acciones', 'Tus propias mini-máquinas'])
    expect(STAGE_1.modules!.flatMap((m) => m.lessonIds)).toEqual(STAGE_1.lessons.map((l) => l.id))
  })

  it('el asistente de bloques arma líneas válidas con sus valores por defecto', () => {
    for (const snippet of Object.values(S) as Snippet[]) {
      if (!snippet.guide) continue
      const line = fillSnippet(snippet, {})
      expect(line, snippet.label).not.toMatch(/\{\w+\}/)
      const program = /^SubProceso\b/.test(line) ? `${line}\nAlgoritmo A\nFinAlgoritmo` : `Algoritmo A\n${line}\nFinAlgoritmo`
      expect(() => parse(program), snippet.label).not.toThrow()
    }
    expect(fillSnippet(S.definir, { caja: 'color', tipo: 'Cadena' })).toBe('Definir color Como Cadena')
  })
})
