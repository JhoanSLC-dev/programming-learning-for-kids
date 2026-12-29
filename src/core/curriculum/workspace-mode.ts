import type { FrameView } from '../engines/types'

/**
 * Layout del taller según el paso:
 * - `stage`: escenario centrado (Aprende primero y 1. Adivina), sin editor a la vista.
 * - `split`: práctica en 2 columnas (Lección | Código y Resultado) para Pruébalo, Cámbialo y Tu turno.
 */
export type WorkspaceMode = 'stage' | 'split'

export interface ModeInput {
  /** La lección tiene los 4 pasos (Adivina primero). */
  hasPredict: boolean
  step: string
  /** Hay tarjetas "Aprende primero" sin ver y la lección no está lograda. */
  guidePending: boolean
  /** El alumno pidió "Ir directo al editor" (solo con la lección lograda o en Modo tutor). */
  bypass: boolean
}

export function workspaceMode({ hasPredict, step, guidePending, bypass }: ModeInput): WorkspaceMode {
  if (bypass) return 'split'
  return guidePending || (hasPredict && step === 'predict') ? 'stage' : 'split'
}

/**
 * Ya empezó a practicar: al recargar vuelve a su código, no a la guía completa.
 * (El Modo tutor salta Adivina sin predicción: ahí la guía todavía no se vio.)
 */
export const practiceStarted = (hasPredict: boolean, lp: { criteriaMet: string[]; primm: { step: string; predictionId: string | null } }): boolean =>
  lp.criteriaMet.length > 0 || (hasPredict && lp.primm.step !== 'predict' && !(lp.primm.step === 'investigate' && lp.primm.predictionId === null))

/** "Ir directo al editor" solo se ofrece a quien ya logró la lección o en Modo tutor. */
export const canBypassStage = (baseDone: boolean, tutorMode: boolean): boolean => baseDone || tutorMode

const DECLARES = /\bDefinir\b|<-|\bLeer\b/i

/**
 * Cajas de memoria (Etapa 1): solo si el programa usa variables (Definir, <-, Leer)
 * o la ejecución ya creó alguna. Sin variables no se muestra el recuadro vacío.
 */
export function showsMemory(code: string, frames: FrameView[] | null): boolean {
  const stripped = code.replace(/"[^"\n]*"/g, '""').replace(/\/\/[^\n]*/g, '')
  return DECLARES.test(stripped) || (frames ?? []).some((f) => f.vars.length > 0)
}
