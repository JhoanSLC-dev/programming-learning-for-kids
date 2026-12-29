import { describe, expect, it } from 'vitest'
import { isLessonUnlocked, isStageUnlocked, nextBaseLesson, stageMastery } from '@/core/curriculum/mastery'
import { isStageComplete } from '@/core/curriculum/diploma'
import { emptyProgress, type StudentProgress } from '@/core/curriculum/state-schema'
import { STAGES } from '@/data/stages'

const all = STAGES[0]!.lessons.map((l) => l.id)
const beforeBoss = all.slice(0, -1)

const done = (...ids: string[]): StudentProgress => ({
  lessons: Object.fromEntries(
    ids.map((id) => [id, { baseDone: true, criteriaMet: [], challengesDone: [], primm: { step: 'done' as const, predictionId: null }, completedAt: null }]),
  ),
})

describe('dominio y desbloqueo', () => {
  it('al inicio solo está abierta la primera lección de la etapa 1', () => {
    const p = emptyProgress()
    expect(isLessonUnlocked(STAGES, p, 'p1-hola')).toBe(true)
    expect(isLessonUnlocked(STAGES, p, 'p1-leer')).toBe(false)
    expect(isLessonUnlocked(STAGES, p, 'p1-jefe-catalogo')).toBe(false)
    expect(isStageUnlocked(STAGES, p, 'stage-2')).toBe(false)
  })

  it('cada lección se abre al completar la anterior', () => {
    expect(isLessonUnlocked(STAGES, done('p1-hola'), 'p1-lineas')).toBe(true)
    expect(isLessonUnlocked(STAGES, done('p1-hola'), 'p1-comas')).toBe(false)
  })

  it('la práctica extra se abre con su lección base y nunca bloquea la siguiente', () => {
    const block1 = done('p1-hola', 'p1-lineas', 'p1-comas', 'p1-debug-saludo')
    expect(isLessonUnlocked(STAGES, block1, 'p1-extra-cartel')).toBe(true)
    expect(isLessonUnlocked(STAGES, block1, 'p1-cajas')).toBe(true)
    expect(isLessonUnlocked(STAGES, done('p1-hola'), 'p1-extra-cartel')).toBe(false)
    expect(nextBaseLesson(STAGES[0]!, 'p1-debug-saludo')?.id).toBe('p1-cajas')
  })

  it('lo ya logrado sigue abierto aunque el currículo inserte lecciones antes', () => {
    expect(isLessonUnlocked(STAGES, done('p1-hola', 'p1-leer'), 'p1-leer')).toBe(true)
    expect(isLessonUnlocked(STAGES, done('p1-hola', 'p1-leer'), 'p1-calculadora')).toBe(true)
  })

  it('el Modo tutor abre todas las lecciones y etapas', () => {
    const p = emptyProgress()
    expect(isLessonUnlocked(STAGES, p, 'p1-jefe-catalogo', true)).toBe(true)
    expect(isLessonUnlocked(STAGES, p, 'c-caja', true)).toBe(true)
    expect(isStageUnlocked(STAGES, p, 'stage-3', true)).toBe(true)
    expect(isLessonUnlocked(STAGES, p, 'no-existe', true)).toBe(false)
  })

  it('el Jefe se abre al completar todas las lecciones base (las extras no hacen falta)', () => {
    const bases = STAGES[0]!.lessons.filter((l) => l.kind !== 'extra' && l.kind !== 'boss').map((l) => l.id)
    expect(isLessonUnlocked(STAGES, done(...bases.slice(1)), 'p1-jefe-catalogo')).toBe(false)
    expect(isLessonUnlocked(STAGES, done(...bases), 'p1-jefe-catalogo')).toBe(true)
    expect(beforeBoss.length).toBeGreaterThan(bases.length)
  })

  it('el diploma pide todas las lecciones base, no solo vencer al Jefe', () => {
    const bases = STAGES[0]!.lessons.filter((l) => l.kind !== 'extra').map((l) => l.id)
    expect(isStageComplete(STAGES[0]!, done('p1-jefe-catalogo'))).toBe(false)
    expect(isStageComplete(STAGES[0]!, done(...bases))).toBe(true)
  })

  it('vencer al Jefe abre la siguiente etapa', () => {
    expect(isStageUnlocked(STAGES, done(...all), 'stage-2')).toBe(true)
  })

  it('cuenta lecciones dominadas por habilidad', () => {
    const m = stageMastery(STAGES[0]!, done('p1-hola'))
    const salida = STAGES[0]!.lessons.filter((l) => l.kind !== 'extra' && l.skills.includes('salida')).length
    expect(m.find((s) => s.skillId === 'salida')).toMatchObject({ mastered: 1, total: salida })
    expect(m.find((s) => s.skillId === 'ciclos')?.mastered).toBe(0)
  })
})
