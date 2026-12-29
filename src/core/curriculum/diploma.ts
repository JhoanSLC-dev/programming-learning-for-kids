import { baseLessons, isLessonDone, type StageLike } from './mastery'
import type { StudentProgress } from './state-schema'

/** Etapa terminada = todas sus lecciones base logradas de verdad (abrirlas con el Modo tutor no cuenta). */
export const isStageComplete = (stage: StageLike, p: StudentProgress): boolean => stage.lessons.length > 0 && baseLessons(stage).every((l) => isLessonDone(p, l.id))

/** Fecha en que se logró la última lección base (null si alguna no tiene fecha). */
export function completedOn(stages: StageLike[], p: StudentProgress): Date | null {
  const dates = stages.flatMap(baseLessons).map((l) => p.lessons[l.id]?.completedAt)
  const last = dates.filter((d): d is string => !!d).sort().at(-1)
  return last ? new Date(last) : null
}
