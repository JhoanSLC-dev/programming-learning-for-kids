import { beforeAll, describe, expect, it } from 'vitest'
import { STAGE_4 } from '@/data/stages/stage-4-js'
import { STAGES } from '@/data/stages'
import { fillTemplate } from '@/data/projects'
import { domQueries, evaluateCriteria, usedScenarios } from '@/core/curriculum/evaluate'
import { runEngine } from '@/core/engines'
import { composeDocument, inspectWeb, setInspector, topLevelNames, withInspection, type InspectRequest } from '@/core/engines/sandbox'
import type { AcceptanceCriterion, Lesson } from '@/core/curriculum/schema'
import { jsdomInspector } from './helpers/web'
import { JS_SOLUTIONS, PROJECT_JS_HTML } from './fixtures/stage-4-solutions'

beforeAll(() => setInspector(jsdomInspector))

/** Revisa como el taller (workspace.checkWeb): página + app.js + escenarios. */
async function evaluate(lesson: Lesson, code: string, criteria: AcceptanceCriterion[] = lesson.criteria): Promise<string[]> {
  const web = lesson.web!
  const html = web.project ? PROJECT_JS_HTML : web.html!
  const req: InspectRequest = {
    queries: domQueries(criteria),
    js: {
      code,
      storage: web.storage ?? {},
      watch: topLevelNames(code),
      scenarios: usedScenarios(criteria).map((id) => ({ key: id, steps: web.scenarios!.find((s) => s.id === id)!.steps, queries: domQueries(criteria, id) })),
    },
  }
  const base = runEngine('web', code, { web: { file: 'js' } })
  const result = withInspection(base, await inspectWeb(composeDocument(html, web.css ?? ''), req))
  return evaluateCriteria(criteria, { code, result })
}
const project = { template: 'catalogo' as const, name: 'Mi Catálogo de Favoritos' }
const starterOf = (l: Lesson): string => fillTemplate(l.scaffolding.starters[l.scaffolding.default]!, project)
const lessons = STAGE_4.lessons

describe('contenido de la Etapa 4 (JavaScript)', () => {
  it('al menos 12 lecciones, 2 de depuración y un Jefe del proyecto con pantalla puente al final', () => {
    expect(lessons.length).toBeGreaterThanOrEqual(12)
    expect(lessons.filter((l) => l.kind === 'debug').length).toBeGreaterThanOrEqual(2)
    expect(lessons.at(-1)).toMatchObject({ kind: 'boss', finale: 'otro-navegador', web: { project: true, file: 'js' } })
    expect(lessons.every((l) => l.engine === 'web' && l.web?.file === 'js')).toBe(true)
    expect(STAGES.find((s) => s.id === 'stage-4')).toBe(STAGE_4)
  })

  it('cubre el temario: let/const, funciones, eventos, formularios, listas, filtros, borrar, JSON y localStorage', () => {
    const all = lessons.map((l) => Object.values(l.scaffolding.starters).join('\n') + (JS_SOLUTIONS[l.id] ?? '')).join('\n')
    for (const k of ['let ', 'const ', 'function ', 'addEventListener("click"', '"submit"', 'forEach', '.filter(', 'splice(', 'JSON.stringify', 'JSON.parse', 'localStorage.setItem'])
      expect(all, k).toContain(k)
  })

  it('las lecciones de concepto traen su guía "Aprende primero"', () => {
    for (const l of lessons.filter((x) => x.kind === 'concept')) expect(l.conceptCards?.length, l.id).toBeGreaterThan(0)
  })

  it.each(lessons.map((l) => [l.id, l] as const))('%s: la solución de referencia cumple los criterios base y los retos', async (_, lesson) => {
    const sol = JS_SOLUTIONS[lesson.id]
    expect(sol, 'falta solución de referencia').toBeDefined()
    expect(await evaluate(lesson, sol!)).toEqual(lesson.criteria.map((c) => c.id))
    for (const ch of lesson.challenges) expect(await evaluate(lesson, sol!, ch.criteria), ch.id).toEqual(ch.criteria.map((c) => c.id))
  })

  it.each(lessons.map((l) => [l.id, l] as const))('%s: el código inicial no logra todo (y solo depuración tiene errores)', async (_, lesson) => {
    const met = await evaluate(lesson, starterOf(lesson))
    expect(met.length).toBeLessThan(lesson.criteria.length)
    expect(met.includes('limpio'), 'limpio').toBe(lesson.kind !== 'debug')
  })

  it('el Jefe exige leer lo guardado: con la lista fija del código no basta', async () => {
    const boss = lessons.at(-1)!
    const fija = JS_SOLUTIONS['j-jefe-catalogo']!.replace('JSON.parse(localStorage.getItem("catalogo") || "[]")', '[{ nombre: "Libro", fav: false }]')
    expect(await evaluate(boss, fija)).not.toContain('lee')
  })

  it('el Jefe no se logra con solo agregar: también hay que guardar, marcar y borrar', async () => {
    const boss = lessons.at(-1)!
    const sinGuardar = JS_SOLUTIONS['j-jefe-catalogo']!.replace('localStorage.setItem("catalogo", JSON.stringify(items))', '')
    const met = await evaluate(boss, sinGuardar)
    expect(met).toEqual(['limpio', 'lee'])
  })
})
