import type { Lesson, Stage } from './schema'
import type { StudentProgress } from './state-schema'

/** Reglas de progreso por dominio. Sin rachas ni vidas: solo lo que el alumno ya logró. */

export const isLessonDone = (p: StudentProgress, lessonId: string): boolean => p.lessons[lessonId]?.baseDone === true

/** `unlockAll`: Modo tutor (Ajustes) — todo abierto para repasar o saltar. */
export function isStageUnlocked(stages: Stage[], p: StudentProgress, stageId: string, unlockAll = false): boolean {
  const i = stages.findIndex((s) => s.id === stageId)
  if (i <= 0 || unlockAll) return i >= 0 && (unlockAll || i === 0)
  const prev = stages[i - 1]!
  const boss = prev.lessons.find((l) => l.kind === 'boss')
  return boss !== undefined && isLessonDone(p, boss.id)
}

/** Práctica extra: opcional, nunca bloquea ni cuenta para avanzar. */
export const isBaseLesson = (l: Lesson): boolean => l.kind !== 'extra'
export const baseLessons = (stage: Stage): Lesson[] => stage.lessons.filter(isBaseLesson)

/**
 * Lecciones en orden: cada lección base abre la siguiente (las extras no cuentan).
 * Una extra se abre con la lección base que la precede. Jefe: todas las bases anteriores.
 * Lo ya logrado siempre sigue abierto (así un cambio de currículo nunca encierra progreso).
 */
export function isLessonUnlocked(stages: Stage[], p: StudentProgress, lessonId: string, unlockAll = false): boolean {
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
export function nextBaseLesson(stage: Stage, lessonId: string): Lesson | null {
  const idx = stage.lessons.findIndex((l) => l.id === lessonId)
  return stage.lessons.slice(idx + 1).find(isBaseLesson) ?? null
}

export interface SkillMastery {
  skillId: string
  label: string
  mastered: number
  total: number
}

export function stageMastery(stage: Stage, p: StudentProgress): SkillMastery[] {
  return stage.skills.map((skill) => {
    const lessons = baseLessons(stage).filter((l: Lesson) => l.skills.includes(skill.id))
    return {
      skillId: skill.id,
      label: skill.label,
      total: lessons.length,
      mastered: lessons.filter((l) => isLessonDone(p, l.id)).length,
    }
  })
}

export function findLesson(stages: Stage[], lessonId: string): { stage: Stage; lesson: Lesson } | null {
  for (const stage of stages) {
    const lesson = stage.lessons.find((l) => l.id === lessonId)
    if (lesson) return { stage, lesson }
  }
  return null
}
