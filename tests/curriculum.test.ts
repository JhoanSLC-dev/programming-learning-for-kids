import { describe, expect, it } from 'vitest'
import { LessonSchema, StagesSchema, type Lesson } from '@/core/curriculum/schema'
import { STAGES } from '@/data/stages'

describe('currículo', () => {
  it('valida completo con Zod', () => {
    const result = StagesSchema.safeParse(STAGES)
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true)
  })

  it('sigue la ruta obligatoria en orden', () => {
    expect(STAGES.map((s) => s.tech)).toEqual(['PSeInt', 'HTML', 'CSS', 'JavaScript', 'Node.js y HTTP', 'Bases de datos', 'Full-Stack'])
  })

  it('la etapa 1 trae una lección de concepto con PRIMM y un Jefe al final', () => {
    const lessons = STAGES[0]!.lessons
    expect(lessons.some((l) => l.kind === 'concept' && l.primm)).toBe(true)
    expect(lessons.at(-1)?.kind).toBe('boss')
  })
})

describe('reglas del esquema de lección', () => {
  const base = STAGES[0]!.lessons[0]!
  const variant = (patch: Partial<Lesson>): unknown => ({ ...structuredClone(base), ...patch })

  it('rechaza un Jefe con pistas', () => {
    expect(LessonSchema.safeParse(variant({ kind: 'boss', primm: undefined, hints: [{ text: 'x' }] })).success).toBe(false)
  })
  it('rechaza un concepto sin PRIMM', () => {
    expect(LessonSchema.safeParse(variant({ primm: undefined })).success).toBe(false)
  })
  it('rechaza PRIMM que apunta a un criterio inexistente', () => {
    const primm = structuredClone(base.primm!)
    primm.make.criteriaIds = ['no-existe']
    expect(LessonSchema.safeParse(variant({ primm })).success).toBe(false)
  })
  it('rechaza expresiones regulares inválidas', () => {
    expect(LessonSchema.safeParse(variant({ criteria: [{ id: 'x', label: 'x', checks: [{ kind: 'code-matches', pattern: '(' }] }] })).success).toBe(false)
  })
  it('rechaza enunciados demasiado largos', () => {
    expect(LessonSchema.safeParse(variant({ goal: 'a'.repeat(400) })).success).toBe(false)
  })
  it('exige el código inicial del nivel por defecto', () => {
    expect(LessonSchema.safeParse(variant({ scaffolding: { default: 'completar', starters: { modificar: 'x' } } })).success).toBe(false)
  })
})
