import type { Lesson, Stage } from './schema'

/**
 * Índice ligero del currículo: lo que necesitan el mapa, el progreso y el desbloqueo.
 * Las lecciones completas se cargan por etapa (src/data/stages/load.ts) al abrir el taller.
 */
export type LessonOutline = Pick<Lesson, 'id' | 'title' | 'kind' | 'skills'> & { project?: true }
export type StageOutline = Pick<Stage, 'id' | 'order' | 'tech' | 'title' | 'summary' | 'why' | 'skills' | 'icon' | 'theme' | 'modules'> & { lessons: LessonOutline[] }

export function outlineOf(s: Stage): StageOutline {
  const { id, order, tech, title, summary, why, skills, icon, theme, modules } = s
  return {
    id, order, tech, title, summary, why, skills, icon, theme, modules,
    lessons: s.lessons.map((l) => ({ id: l.id, title: l.title, kind: l.kind, skills: l.skills, ...(l.web?.project ? { project: true as const } : {}) })),
  }
}
