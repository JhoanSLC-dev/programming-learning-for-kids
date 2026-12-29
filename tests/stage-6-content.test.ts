import { beforeAll, describe, expect, it } from 'vitest'
import { STAGE_6 } from '@/data/stages/stage-6-db'
import { STAGES } from '@/data/stages'
import { evaluateCriteria, sqlQueries } from '@/core/curriculum/evaluate'
import { runEngine } from '@/core/engines'
import { inspectSql, setSqlInspector, withSql } from '@/core/engines/sql'
import type { AcceptanceCriterion, Lesson } from '@/core/curriculum/schema'
import { nodeSqlInspector } from './helpers/sql'
import { SQL_SOLUTIONS } from './fixtures/stage-6-solutions'

beforeAll(() => setSqlInspector(nodeSqlInspector))

/** Revisa como el taller (workspace.checkSql): datos de la lección + código, y las consultas de los criterios. */
async function evaluate(lesson: Lesson, code: string, criteria: AcceptanceCriterion[] = lesson.criteria): Promise<string[]> {
  const result = withSql(runEngine('sql', code), await inspectSql({ setup: lesson.sql!.setup, code, ...sqlQueries(criteria) }))
  return evaluateCriteria(criteria, { code, result })
}
const lessons = STAGE_6.lessons
const starterOf = (l: Lesson): string => l.scaffolding.starters[l.scaffolding.default]!

describe('contenido de la Etapa 6 (Bases de datos)', () => {
  it('lecciones de SQL, 2 misiones de rescate y un Jefe al final', () => {
    expect(lessons.filter((l) => l.kind !== 'extra').length).toBe(14)
    expect(lessons.filter((l) => l.kind === 'extra').length).toBe(4)
    expect(lessons.filter((l) => l.kind === 'debug').length).toBe(2)
    expect(lessons.at(-1)?.kind).toBe('boss')
    expect(lessons.every((l) => l.engine === 'sql' && l.sql)).toBe(true)
    expect(STAGES.find((s) => s.id === 'stage-6')).toBe(STAGE_6)
  })

  it('cubre el temario: SELECT, WHERE, ORDER BY, COUNT, INSERT, UPDATE, DELETE, CREATE TABLE y JOIN', () => {
    const all = lessons.map((l) => Object.values(l.scaffolding.starters).join('\n') + (SQL_SOLUTIONS[l.id] ?? '')).join('\n')
    for (const k of ['SELECT *', 'WHERE', "= '", 'ORDER BY', 'DESC', 'COUNT(*)', 'INSERT INTO', 'UPDATE', 'DELETE FROM', 'CREATE TABLE', 'PRIMARY KEY', 'JOIN']) expect(all, k).toContain(k)
  })

  it('los datos iniciales de cada lección son SQL válido', async () => {
    for (const l of lessons) expect((await inspectSql({ setup: l.sql!.setup, code: '', probes: [], references: [] })).error, l.id).toBeNull()
  })

  it.each(lessons.map((l) => [l.id, l] as const))('%s: la solución de referencia cumple los criterios base y los retos', async (_, lesson) => {
    const sol = SQL_SOLUTIONS[lesson.id]
    expect(sol, 'falta solución de referencia').toBeDefined()
    expect(await evaluate(lesson, sol!)).toEqual(lesson.criteria.map((c) => c.id))
    for (const ch of lesson.challenges) expect(await evaluate(lesson, sol!, ch.criteria), ch.id).toEqual(ch.criteria.map((c) => c.id))
  })

  it.each(lessons.map((l) => [l.id, l] as const))('%s: el código inicial no logra todo (y solo los rescates tienen errores)', async (_, lesson) => {
    const met = await evaluate(lesson, starterOf(lesson))
    expect(met.length).toBeLessThan(lesson.criteria.length)
    expect(met.includes('limpio'), 'limpio').toBe(lesson.kind !== 'debug')
  })

  it('las comparaciones con sameAs tienen respuesta: la consulta de referencia funciona sobre los datos iniciales', async () => {
    for (const l of lessons) {
      const { references } = sqlQueries([...l.criteria, ...l.challenges.flatMap((c) => c.criteria)])
      const ins = await inspectSql({ setup: l.sql!.setup, code: '', probes: [], references })
      for (const q of references) expect(ins.references[q]?.rows.length, `${l.id}: ${q}`).toBeGreaterThan(0)
    }
  })

  it('el rescate del UPDATE: arreglar solo la tabla no alcanza, falta el WHERE', async () => {
    const l = lessons.find((x) => x.id === 'q-rescate-cambio')!
    expect(await evaluate(l, starterOf(l).replace('UPDATE mascota ', 'UPDATE mascotas '))).toEqual(['limpio', 'toby'])
  })

  it('el Jefe no se logra solo con la tabla de categorías', async () => {
    const boss = lessons.at(-1)!
    expect(await evaluate(boss, starterOf(boss))).toEqual(['limpio'])
  })
})
