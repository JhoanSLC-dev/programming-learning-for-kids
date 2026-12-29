import { describe, expect, it } from 'vitest'
import { dueReviews, nextReview } from '@/core/curriculum/review'
import { buildReport } from '@/core/curriculum/report'
import { OUTLINE } from '@/data/stages/outline'
import type { StudentProgress } from '@/core/curriculum/state-schema'
import { STAGES } from '@/data/stages'

const now = new Date('2026-12-29T12:00:00.000Z')
const lp = (completedAt: string | null, baseDone = true) => ({ baseDone, criteriaMet: [], challengesDone: [], primm: { step: 'done' as const, predictionId: null }, completedAt })

describe('Calentamiento', () => {
  it('pregunta solo lecciones logradas hace al menos dos días, la más atrasada primero', () => {
    const p: StudentProgress = { lessons: { 'p1-hola': lp('2026-12-20T00:00:00.000Z'), 'p1-lineas': lp('2026-12-18T00:00:00.000Z'), 'p1-comas': lp('2026-12-29T00:00:00.000Z'), 'p1-cajas': lp(null, false) } }
    expect(dueReviews(OUTLINE, p, now)).toEqual(['p1-lineas', 'p1-hola'])
  })
  it('recordar aleja el repaso; olvidar lo acerca a mañana', () => {
    const a = nextReview(undefined, true, now)
    expect(a).toEqual({ box: 1, due: '2027-01-01T12:00:00.000Z' })
    expect(nextReview(a, true, now).due > a.due).toBe(true)
    expect(nextReview({ box: 4, due: a.due }, false, now)).toEqual({ box: 0, due: '2026-12-30T12:00:00.000Z' })
    expect(dueReviews(OUTLINE, { lessons: { 'p1-hola': lp('2026-12-01T00:00:00.000Z') }, reviews: { 'p1-hola': a } }, now)).toEqual([])
  })
  it('toda lección de concepto tiene pregunta de Adivina', () => {
    for (const l of STAGES.flatMap((s) => s.lessons).filter((x) => x.kind === 'concept')) expect(l.primm, l.id).toBeDefined()
  })
})

describe('informe para la persona adulta', () => {
  it('cuenta lecciones base, días con avances y destaca donde más insistió', () => {
    const r = buildReport(OUTLINE, {
      lessons: { 'p1-hola': lp('2026-12-20T15:00:00.000Z'), 'p1-lineas': lp('2026-12-21T15:00:00.000Z'), 'p1-extra-cartel': lp('2026-12-21T15:30:00.000Z'), 'p1-comas': lp(null, false) },
      activity: { 'p1-hola': { runs: 2, errors: 0, hints: 0 }, 'p1-lineas': { runs: 9, errors: 4, hints: 1 }, 'p1-comas': { runs: 3, errors: 3, hints: 0 } },
    })
    expect(r).toMatchObject({ done: 2, total: 122, activeDays: 2, lastDay: '2026-12-21T15:30:00.000Z' })
    expect(r.hard.map((h) => h.id)).toEqual(['p1-comas', 'p1-lineas'])
  })
})
