import type { ConsoleLine, JsValue } from '../sandbox/runtime'
import type { SqlRows, SqlTable } from '../sql/types'

/** Contrato del simulador de servidor (Express simulado). TS puro. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'
export const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'DELETE']

export interface HttpRequest {
  method: HttpMethod
  /** Ruta pedida, con o sin ?consulta: /tareas/2 */
  path: string
  /** Cuerpo JSON (POST y PUT). */
  body?: JsValue
}

export interface HttpResponse {
  status: number
  body: JsValue
  /** json: res.json · text: res.send("…") · empty: sin cuerpo. */
  kind: 'json' | 'text' | 'empty'
}

/** Error visto dentro del servidor. `code`: error propio del simulador (si no, es un error de JavaScript). */
export interface ServerErrorInfo {
  name: string
  message: string
  line: number | null
  code?: string
  word?: string
}

/** Lo que pasó al arrancar el servidor (código de primer nivel). */
export interface ServerInfo {
  listening: boolean
  port: number | null
  routes: { method: HttpMethod; path: string }[]
  console: ConsoleLine[]
  error: ServerErrorInfo | null
}

/** Una petición y su respuesta (null si el servidor no llegó a responder). */
export interface HttpExchange {
  request: HttpRequest
  response: HttpResponse | null
  console: ConsoleLine[]
  error: ServerErrorInfo | null
}

/** Revisión: arranque + cada caso jugado en un servidor recién encendido. */
export interface HttpInspection {
  server: ServerInfo
  cases: Record<string, HttpExchange[]>
  /** Con base de datos: cómo quedaron las tablas al terminar cada caso (y las consultas de revisión). */
  db?: Record<string, ServerDbState>
}

/** Base de datos del servidor (better-sqlite3 simulado): tablas + consultas de revisión. */
export interface ServerDbState {
  tables: SqlTable[]
  probes: Record<string, SqlRows | null>
}
