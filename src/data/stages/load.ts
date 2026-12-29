import type { Stage } from '@/core/curriculum/schema'

/** Lecciones completas, etapa por etapa: solo se descarga la que se abre. */
const LOADERS: Record<string, () => Promise<Stage>> = {
  'stage-1': async () => (await import('./stage-1-pseint')).STAGE_1,
  'stage-2': async () => (await import('./stage-2-html')).STAGE_2,
  'stage-3': async () => (await import('./stage-3-css')).STAGE_3,
  'stage-4': async () => (await import('./stage-4-js')).STAGE_4,
  'stage-5': async () => (await import('./stage-5-node')).STAGE_5,
  'stage-6': async () => (await import('./stage-6-db')).STAGE_6,
  'stage-7': async () => (await import('./stage-7-fullstack')).STAGE_7,
}
export function loadStage(id: string): Promise<Stage> {
  const load = LOADERS[id]
  return load ? load() : Promise.reject(new Error(`Etapa desconocida: ${id}`))
}
