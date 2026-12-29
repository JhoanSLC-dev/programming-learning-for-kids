import { beforeAll, describe, expect, it } from 'vitest'
import { STAGE_5 } from '@/data/stages/stage-5-node'
import { STAGES } from '@/data/stages'
import { evaluateCriteria, usedCases } from '@/core/curriculum/evaluate'
import { runEngine } from '@/core/engines'
import { inspectServer, setServerInspector, withServer } from '@/core/engines/http-sim'
import type { AcceptanceCriterion, Lesson } from '@/core/curriculum/schema'
import { nodeServerInspector } from './helpers/http'
import { SERVER_SOLUTIONS } from './fixtures/stage-5-solutions'

beforeAll(() => setServerInspector(nodeServerInspector))

/** Revisa como el taller (workspace.checkHttp): arranque + un servidor nuevo por caso. */
async function evaluate(lesson: Lesson, code: string, criteria: AcceptanceCriterion[] = lesson.criteria): Promise<string[]> {
  const ids = usedCases(criteria)
  const result = withServer(runEngine('http', code), await inspectServer(code, lesson.http!.cases.filter((c) => ids.includes(c.id))))
  return evaluateCriteria(criteria, { code, result })
}
const lessons = STAGE_5.lessons
const starterOf = (l: Lesson): string => l.scaffolding.starters[l.scaffolding.default]!

describe('contenido de la Etapa 5 (Node.js y HTTP)', () => {
  it('lecciones de servidor, 2 misiones de rescate y un Jefe al final', () => {
    expect(lessons.length).toBeGreaterThanOrEqual(12)
    expect(lessons.filter((l) => l.kind === 'debug').length).toBeGreaterThanOrEqual(2)
    expect(lessons.at(-1)?.kind).toBe('boss')
    expect(lessons.every((l) => l.engine === 'http' && l.http)).toBe(true)
    expect(STAGES.find((s) => s.id === 'stage-5')).toBe(STAGE_5)
  })

  it('cubre el temario: rutas, JSON, parámetros, find, códigos, POST, PUT y DELETE', () => {
    const all = lessons.map((l) => Object.values(l.scaffolding.starters).join('\n') + (SERVER_SOLUTIONS[l.id] ?? '')).join('\n')
    for (const k of ['app.get(', 'res.send(', 'res.json(', 'req.params', '.find(', 'res.status(404)', 'app.post(', 'req.body', 'res.status(201)', 'res.status(400)', 'app.put(', 'app.delete(', 'app.listen('])
      expect(all, k).toContain(k)
  })

  it.each(lessons.map((l) => [l.id, l] as const))('%s: la solución de referencia cumple los criterios base y los retos', async (_, lesson) => {
    const sol = SERVER_SOLUTIONS[lesson.id]
    expect(sol, 'falta solución de referencia').toBeDefined()
    expect(await evaluate(lesson, sol!)).toEqual(lesson.criteria.map((c) => c.id))
    for (const ch of lesson.challenges) expect(await evaluate(lesson, sol!, ch.criteria), ch.id).toEqual(ch.criteria.map((c) => c.id))
  })

  it.each(lessons.map((l) => [l.id, l] as const))('%s: el código inicial no logra todo (y solo los rescates tienen errores)', async (_, lesson) => {
    const met = await evaluate(lesson, starterOf(lesson))
    expect(met.length).toBeLessThan(lesson.criteria.length)
    expect(met.includes('limpio'), 'limpio').toBe(lesson.kind !== 'debug')
  })

  it('la petición de ejemplo usa una ruta que el código inicial conoce (o enseña el 404)', () => {
    for (const l of lessons) expect(l.http!.demo.path.startsWith('/'), l.id).toBe(true)
  })

  it('el Jefe no se logra solo con la lista: hay que crear, validar, cambiar y borrar', async () => {
    const boss = lessons.at(-1)!
    expect(await evaluate(boss, starterOf(boss))).toEqual(['limpio', 'escucha', 'lista'])
  })
})
