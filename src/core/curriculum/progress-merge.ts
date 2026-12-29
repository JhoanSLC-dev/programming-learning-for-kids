import { LessonProgressSchema, type LessonProgress, type StudentProgress } from './state-schema'
import { PrimmStepSchema } from './schema'

const STEPS = PrimmStepSchema.options
const union = (a: string[], b: string[]): string[] => [...new Set([...a, ...b])]

function mergeLesson(a: LessonProgress, b: LessonProgress): LessonProgress {
  const ahead = STEPS.indexOf(b.primm.step) > STEPS.indexOf(a.primm.step) ? b : a
  return {
    baseDone: a.baseDone || b.baseDone,
    criteriaMet: union(a.criteriaMet, b.criteriaMet),
    challengesDone: union(a.challengesDone, b.challengesDone),
    primm: { ...ahead.primm },
    completedAt: a.completedAt ?? b.completedAt,
  }
}

/** Une dos avances del mismo alumno (dos pestañas): nunca se pierde lo logrado en ninguna. */
export function mergeProgress(a: StudentProgress, b: StudentProgress): StudentProgress {
  const lessons = { ...a.lessons }
  for (const [id, lp] of Object.entries(b.lessons)) lessons[id] = lessons[id] ? mergeLesson(lessons[id], lp) : lp
  return { ...b, ...a, lessons }
}

/** Reconstruye una lección dañada con sus campos sanos: si constaba como lograda, sigue lograda. */
export function rescueLesson(entry: unknown): LessonProgress | undefined {
  if (typeof entry !== 'object' || entry === null) return undefined
  const e = entry as Record<string, unknown>
  const shape = LessonProgressSchema.shape
  const pick = <T>(schema: { safeParse: (v: unknown) => { success: boolean; data?: T } }, value: unknown, or: T): T => {
    const r = schema.safeParse(value)
    return r.success ? r.data! : or
  }
  const baseDone = pick(shape.baseDone, e.baseDone, false)
  return {
    baseDone,
    criteriaMet: pick(shape.criteriaMet, e.criteriaMet, []),
    challengesDone: pick(shape.challengesDone, e.challengesDone, []),
    primm: pick(shape.primm, e.primm, { step: baseDone ? ('done' as const) : ('predict' as const), predictionId: null }),
    completedAt: pick(shape.completedAt, e.completedAt, null),
  }
}
