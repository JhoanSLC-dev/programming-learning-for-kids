import type { LessonKind, Skill } from './schema'
import type { StudentProgress } from './state-schema'

/** Lo mínimo que necesitan estas reglas: sirven para la etapa completa y para su índice (outline). */
export interface LessonLike {
  id: string
  title: string
  kind: LessonKind
  skills: string[]
}
export interface StageLike<L extends LessonLike = LessonLike> {
  id: string
  skills: Skill[]
  lessons: L[]
}

/** Reglas de progreso por dominio. Sin rachas ni vidas: solo lo que el alumno ya logró. */

export const isLessonDone = (p: StudentProgress, lessonId: string): boolean => p.lessons[lessonId]?.baseDone === true

/** `unlockAll`: Modo tutor (Ajustes) — todo abierto para repasar o saltar. */
export function isStageUnlocked(stages: StageLike[], p: StudentProgress, stageId: string, unlockAll = false): boolean {
  const i = stages.findIndex((s) => s.id === stageId)
  if (i <= 0 || unlockAll) return i >= 0 && (unlockAll || i === 0)
  const prev = stages[i - 1]!
  const boss = prev.lessons.find((l) => l.kind === 'boss')
  return boss !== undefined && isLessonDone(p, boss.id)
}

/** Práctica extra: opcional, nunca bloquea ni cuenta para avanzar. */
export const isBaseLesson = (l: LessonLike): boolean => l.kind !== 'extra'
export const baseLessons = <L extends LessonLike>(stage: StageLike<L>): L[] => stage.lessons.filter(isBaseLesson)

/**
 * Lecciones en orden: cada lección base abre la siguiente (las extras no cuentan).
 * Una extra se abre con la lección base que la precede. Jefe: todas las bases anteriores.
 * Lo ya logrado siempre sigue abierto (así un cambio de currículo nunca encierra progreso).
 */
export function isLessonUnlocked(stages: StageLike[], p: StudentProgress, lessonId: string, unlockAll = false): boolean {
  const stage = stages.find((s) => s.lessons.some((l) => l.id === lessonId))
  if (!stage || !isStageUnlocked(stages, p, stage.id, unlockAll)) return false
  if (unlockAll || isLessonDone(p, lessonId)) return true
  const idx = stage.lessons.findIndex((l) => l.id === lessonId)
  const before = stage.lessons.slice(0, idx).filter(isBaseLesson)
  if (stage.lessons[idx]!.kind === 'boss') return before.every((l) => isLessonDone(p, l.id))
  const prev = before.at(-1)
  return prev === undefined || isLessonDone(p, prev.id)
}

/** Siguiente lección base después de `lessonId` (o null al final de la etapa). */
export function nextBaseLesson<L extends LessonLike>(stage: StageLike<L>, lessonId: string): L | null {
  const idx = stage.lessons.findIndex((l) => l.id === lessonId)
  return stage.lessons.slice(idx + 1).find(isBaseLesson) ?? null
}

export interface SkillMastery {
  skillId: string
  label: string
  mastered: number
  total: number
}

export function stageMastery(stage: StageLike, p: StudentProgress): SkillMastery[] {
  return stage.skills.map((skill) => {
    const lessons = baseLessons(stage).filter((l) => l.skills.includes(skill.id))
    return {
      skillId: skill.id,
      label: skill.label,
      total: lessons.length,
      mastered: lessons.filter((l) => isLessonDone(p, l.id)).length,
    }
  })
}

export function findLesson<S extends StageLike>(stages: S[], lessonId: string): { stage: S; lesson: S['lessons'][number] } | null {
  for (const stage of stages) {
    const lesson = stage.lessons.find((l) => l.id === lessonId)
    if (lesson) return { stage, lesson }
  }
  return null
}
