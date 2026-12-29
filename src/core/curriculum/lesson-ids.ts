import type { StudentProgress, WorkspaceState } from './state-schema'

/**
 * Ids de lección que cambiaron al reordenar el currículo ("1 concepto nuevo por lección").
 * Una lección que se partió en dos conserva su progreso en la primera mitad.
 * Las demás lecciones mantuvieron su id, así que su progreso se conserva tal cual.
 */
export const LESSON_RENAMES: Readonly<Record<string, string>> = {
  'h-enlaces-imagenes': 'h-enlaces',
  'h-formularios': 'h-form-campos',
}

function renameKeys<T>(record: Record<string, T>): Record<string, T> {
  const out: Record<string, T> = {}
  for (const [id, value] of Object.entries(record)) {
    const next = LESSON_RENAMES[id] ?? id
    if (!(next in out) || next === id) out[next] = value
  }
  return out
}

/** Idempotente: aplicarla dos veces da lo mismo. */
export const migrateProgressIds = (p: StudentProgress): StudentProgress => ({ ...p, lessons: renameKeys(p.lessons) })

export const migrateWorkspaceIds = (w: WorkspaceState): WorkspaceState => ({
  ...w,
  drafts: renameKeys(w.drafts),
  lastLessonId: w.lastLessonId === null ? null : (LESSON_RENAMES[w.lastLessonId] ?? w.lastLessonId),
})
