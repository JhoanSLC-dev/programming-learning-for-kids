import { baseLessons, isLessonDone, type LessonLike, type StageLike } from './mastery'
import type { StudentProgress } from './state-schema'

/** Resumen para la persona adulta: qué logró, qué le costó y cómo acompañar. */
export interface ReportLesson {
  id: string
  title: string
  runs: number
  errors: number
  hints: number
  done: boolean
}
export interface Report {
  done: number
  total: number
  lastDay: string | null
  /** Días distintos en que terminó alguna lección. */
  activeDays: number
  recent: { id: string; title: string; at: string }[]
  /** Donde más insistió: intentos, errores o pistas por encima de lo normal. */
  hard: ReportLesson[]
}
const HARD_RUNS = 6

export function buildReport(stages: StageLike[], p: StudentProgress): Report {
  const all: LessonLike[] = stages.flatMap((s) => s.lessons)
  const base = stages.flatMap(baseLessons)
  const dated = all
    .flatMap((l) => {
      const at = p.lessons[l.id]?.completedAt
      return at ? [{ id: l.id, title: l.title, at }] : []
    })
    .sort((a, b) => b.at.localeCompare(a.at))
  const hard = all
    .flatMap((l) => {
      const a = p.activity?.[l.id]
      return a && (a.runs >= HARD_RUNS || a.errors >= 3 || a.hints >= 2) ? [{ id: l.id, title: l.title, ...a, done: isLessonDone(p, l.id) }] : []
    })
    .sort((a, b) => Number(a.done) - Number(b.done) || b.runs + b.errors - (a.runs + a.errors))
    .slice(0, 6)
  return {
    done: base.filter((l) => isLessonDone(p, l.id)).length,
    total: base.length,
    lastDay: dated[0]?.at ?? null,
    activeDays: new Set(dated.map((d) => new Date(d.at).toDateString())).size,
    recent: dated.slice(0, 5),
    hard,
  }
}
