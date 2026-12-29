import { beforeAll, describe, expect, it } from 'vitest'
import { STAGE_2 } from '@/data/stages/stage-2-html'
import { STAGE_3 } from '@/data/stages/stage-3-css'
import { fillTemplate } from '@/data/projects'
import { domQueries, evaluateCriteria } from '@/core/curriculum/evaluate'
import { runEngine } from '@/core/engines'
import { composeDocument, inspectWeb, setInspector } from '@/core/engines/sandbox'
import type { Lesson } from '@/core/curriculum/schema'
import { jsdomInspector } from './helpers/web'
import { PROJECT_HTML, WEB_SOLUTIONS } from './fixtures/stage-2-3-solutions'

beforeAll(() => setInspector(jsdomInspector))

/** Revisa como el taller: errores del archivo editado + DOM del documento compuesto. */
async function evaluate(lesson: Lesson, code: string): Promise<string[]> {
  const web = lesson.web!
  const html = web.file === 'html' ? code : web.project ? PROJECT_HTML : web.html!
  const css = web.file === 'css' ? code : (web.css ?? '')
  const result = runEngine('web', code, { web: { file: web.file } })
  if (!result.error) result.dom = (await inspectWeb(composeDocument(html, css), { queries: domQueries(lesson.criteria) })).dom
  return evaluateCriteria(lesson.criteria, { code, result })
}
const project = { template: 'catalogo' as const, name: 'Mi Catálogo de Favoritos' }
const starterOf = (l: Lesson): string => fillTemplate(l.scaffolding.starters[l.scaffolding.default]!, project)
const all = [...STAGE_2.lessons, ...STAGE_3.lessons]

describe('contenido de las Etapas 2 y 3', () => {
  it.each([STAGE_2, STAGE_3].map((s) => [s.tech, s] as const))('%s: al menos 10 lecciones, 2 de depuración y un Jefe del proyecto al final', (_, stage) => {
    expect(stage.lessons.length).toBeGreaterThanOrEqual(10)
    expect(stage.lessons.filter((l) => l.kind === 'debug').length).toBeGreaterThanOrEqual(2)
    expect(stage.lessons.at(-1)).toMatchObject({ kind: 'boss', web: { project: true } })
    expect(stage.lessons.every((l) => l.engine === 'web')).toBe(true)
  })

  it.each(all.map((l) => [l.id, l] as const))('%s: la solución de referencia cumple todos los criterios base', async (id, lesson) => {
    const sol = WEB_SOLUTIONS[id]
    expect(sol, 'falta solución de referencia').toBeDefined()
    expect(await evaluate(lesson, sol!)).toEqual(lesson.criteria.map((c) => c.id))
  })

  it.each(all.filter((l) => l.kind === 'debug').map((l) => [l.id, l] as const))('%s: el código roto falla al menos un criterio', async (_, lesson) => {
    expect((await evaluate(lesson, starterOf(lesson))).length).toBeLessThan(lesson.criteria.length)
  })

  it('los códigos iniciales no tienen errores (salvo depuración) y "completar" tiene huecos', () => {
    for (const l of all) {
      const { completar } = l.scaffolding.starters
      if (completar !== undefined) expect(completar, l.id).toContain('___')
      if (l.kind !== 'debug') expect(runEngine('web', starterOf(l), { web: { file: l.web!.file } }).error, l.id).toBeNull()
    }
  })

  it('el HTML fijo de las lecciones de CSS no tiene errores', () => {
    for (const l of STAGE_3.lessons) if (l.web?.html) expect(runEngine('web', l.web.html).error, l.id).toBeNull()
  })

  it('las lecciones del proyecto se siembran con la plantilla elegida', () => {
    const seed = fillTemplate(STAGE_2.lessons.find((l) => l.id === 'h-proyecto-portada')!.scaffolding.starters.modificar!, { template: 'refugio', name: 'Refugio Luna' })
    expect(seed).toContain('<h1>Refugio Luna</h1>')
    expect(seed).not.toMatch(/\{\{/)
  })
})
