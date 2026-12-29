import { beforeAll, describe, expect, it } from 'vitest'
import { STAGE_7 } from '@/data/stages/stage-7-fullstack'
import { STAGES } from '@/data/stages'
import { fillTemplate } from '@/data/projects'
import { dbProbes, domQueries, evaluateCriteria, usedCases, usedScenarios } from '@/core/curriculum/evaluate'
import { runEngine } from '@/core/engines'
import { inspectServer, setServerInspector, withServer } from '@/core/engines/http-sim'
import { composeDocument, inspectWeb, setInspector, topLevelNames, withInspection, type InspectRequest } from '@/core/engines/sandbox'
import type { AcceptanceCriterion, Lesson } from '@/core/curriculum/schema'
import { jsdomInspector, nodePageServer } from './helpers/web'
import { nodeServerInspector } from './helpers/http'
import { FULLSTACK_SOLUTIONS } from './fixtures/stage-7-solutions'

beforeAll(() => {
  setServerInspector(nodeServerInspector)
  setInspector(jsdomInspector)
})

/** Revisa como el taller: checkHttp (servidor nuevo por caso, con su base) o checkWeb (página + servidor fijo). */
async function evaluate(lesson: Lesson, code: string, criteria: AcceptanceCriterion[] = lesson.criteria): Promise<string[]> {
  if (lesson.engine === 'http') {
    const ids = usedCases(criteria)
    const cases = lesson.http!.cases.filter((c) => ids.includes(c.id))
    const result = withServer(runEngine('http', code), await inspectServer(code, cases, { db: lesson.http!.db, probes: dbProbes(criteria) }))
    return evaluateCriteria(criteria, { code, result })
  }
  const web = lesson.web!
  const req: InspectRequest = {
    queries: domQueries(criteria),
    js: {
      code,
      storage: {},
      watch: topLevelNames(code),
      scenarios: usedScenarios(criteria).map((id) => ({ key: id, steps: web.scenarios!.find((s) => s.id === id)!.steps, queries: domQueries(criteria, id) })),
      server: { start: await nodePageServer(web.server!.code, web.server!.db), probes: dbProbes(criteria) },
    },
  }
  const result = withInspection(runEngine('web', code, { web: { file: 'js' } }), await inspectWeb(composeDocument(web.html!, ''), req))
  return evaluateCriteria(criteria, { code, result })
}
const project = { template: 'catalogo' as const, name: 'Mi Catálogo de Favoritos' }
const starterOf = (l: Lesson): string => fillTemplate(l.scaffolding.starters[l.scaffolding.default]!, project)
const lessons = STAGE_7.lessons

describe('contenido de la Etapa 7 (Full-Stack)', () => {
  it('12 lecciones base + 4 extra, 2 misiones de rescate y el Jefe del proyecto al final', () => {
    expect(lessons.filter((l) => l.kind !== 'extra').length).toBe(12)
    expect(lessons.filter((l) => l.kind === 'extra').length).toBe(4)
    expect(lessons.filter((l) => l.kind === 'debug').length).toBe(2)
    expect(lessons.at(-1)).toMatchObject({ kind: 'boss', engine: 'http', http: { project: true } })
    expect(lessons.every((l) => (l.engine === 'http' && l.http?.db) || (l.engine === 'web' && l.web?.server))).toBe(true)
    expect(STAGES.find((s) => s.id === 'stage-7')).toBe(STAGE_7)
  })

  it('cubre el temario: base de datos, ?, run, fetch, envío, validación, errores y salud', () => {
    const all = lessons.map((l) => Object.values(l.scaffolding.starters).join('\n') + (FULLSTACK_SOLUTIONS[l.id] ?? '')).join('\n')
    for (const k of ['require("better-sqlite3")', '.all()', '.get(', '.run(', 'lastInsertRowid', 'info.changes', 'await fetch', 'respuesta.json()', 'method: "POST"', 'Content-Type', 'JSON.stringify', 'res.status(400)', 'respuesta.ok', 'Cargando', '/api/salud'])
      expect(all, k).toContain(k)
  })

  it.each(lessons.map((l) => [l.id, l] as const))('%s: la solución de referencia cumple los criterios base y los retos', async (_, lesson) => {
    const sol = FULLSTACK_SOLUTIONS[lesson.id]
    expect(sol, 'falta solución de referencia').toBeDefined()
    expect(await evaluate(lesson, sol!)).toEqual(lesson.criteria.map((c) => c.id))
    for (const ch of lesson.challenges) expect(await evaluate(lesson, sol!, ch.criteria), ch.id).toEqual(ch.criteria.map((c) => c.id))
  })

  it.each(lessons.map((l) => [l.id, l] as const))('%s: el código inicial no logra todo (y solo los rescates fallan al ejecutar)', async (_, lesson) => {
    const met = await evaluate(lesson, starterOf(lesson))
    expect(met.length, met.join(',')).toBeLessThan(lesson.criteria.length)
    expect(met.includes('limpio'), 'limpio').toBe(lesson.kind !== 'debug')
  })
})
