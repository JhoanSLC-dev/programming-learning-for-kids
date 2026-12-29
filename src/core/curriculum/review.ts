import { isLessonDone, type StageLike } from './mastery'
import type { Review, StudentProgress } from './state-schema'

/**
 * Calentamiento: repaso espaciado con las preguntas de Adivina de lecciones ya logradas.
 * Recordar aleja la próxima vez; olvidar la acerca. Sin estrellas, vidas ni límites.
 */
const DAY = 86_400_000
export const INTERVALS = [1, 3, 7, 14, 30, 60] as const
export const WARMUP_SIZE = 3

/** Cuándo toca repasarla (la primera vez, un par de días después de lograrla). */
function dueAt(p: StudentProgress, lessonId: string): number {
  const r = p.reviews?.[lessonId]
  if (r) return Date.parse(r.due)
  const done = p.lessons[lessonId]?.completedAt
  return done ? Date.parse(done) + 2 * DAY : 0
}

/** Lecciones de concepto (las que tienen Adivina) que ya toca repasar, la más atrasada primero. */
export function dueReviews(stages: StageLike[], p: StudentProgress, now: Date): string[] {
  return stages
    .flatMap((s) => s.lessons)
    .filter((l) => l.kind === 'concept' && isLessonDone(p, l.id))
    .map((l) => ({ id: l.id, at: dueAt(p, l.id) }))
    .filter((x) => x.at <= now.getTime())
    .sort((a, b) => a.at - b.at)
    .map((x) => x.id)
}

export function nextReview(previous: Review | undefined, remembered: boolean, now: Date): Review {
  const box = remembered ? Math.min((previous?.box ?? 0) + 1, INTERVALS.length - 1) : 0
  return { box, due: new Date(now.getTime() + INTERVALS[box]! * DAY).toISOString() }
}
