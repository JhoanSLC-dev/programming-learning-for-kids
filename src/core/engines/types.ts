/** Contrato común de los motores. TS puro: sin Vue, sin Pinia. */
import type { DomSnapshot } from './sandbox/collect'
import type { JsRun } from './sandbox/runtime'
import type { HttpInspection, ServerDbState } from './http-sim/types'
import type { SqlInspection } from './sql/types'

export interface OutputLine {
  text: string
  /** Línea del código que produjo la salida (para Investigar). */
  line: number
  /** Eco de lo que el alumno escribió en un Leer (no cuenta para los criterios). */
  echo?: boolean
}

export interface EngineError {
  /** Código estable que el traductor humano convierte en mensaje llano. */
  code: string
  line: number | null
  /** Mensaje técnico original: nunca se muestra como único mensaje. */
  raw: string
  data: Record<string, string>
}

export interface VarView {
  name: string
  /** Etiqueta para el alumno: Entero, Real, Cadena, Lógico, número… */
  type: string
  declared: boolean
  /** Valor ya formateado, o null si todavía no tiene valor. */
  value: string | null
}
export interface FrameView {
  name: string
  vars: VarView[]
}

export interface StageView {
  cols: number
  rows: number
  x: number
  y: number
  dir: 'N' | 'E' | 'S' | 'O'
  goal: { x: number; y: number }
  walls: { x: number; y: number }[]
  path: { x: number; y: number }[]
  crashed: boolean
  reachedGoal: boolean
}

export interface RunResult {
  output: OutputLine[]
  /** Líneas ejecutadas en orden. */
  trace: number[]
  error: EngineError | null
  frames: FrameView[]
  stage: StageView | null
  /** Motor web: DOM y estilos leídos dentro del iframe (lo añade la revisión asíncrona). */
  dom?: DomSnapshot
  /** JavaScript: lo que vio el runtime (consola, memoria, localStorage) y cada escenario jugado. */
  js?: { run: JsRun; scenarios: Record<string, RunResult> }
  /** Servidor (Express simulado): arranque y cada caso de revisión. */
  http?: HttpInspection
  /** SQL: tablas antes y después, cada instrucción y las consultas de los criterios. */
  sql?: SqlInspection
  /** Página con servidor (Etapa 7): cómo quedó la base del servidor tras la carga o el escenario. */
  serverDb?: ServerDbState | null
}
