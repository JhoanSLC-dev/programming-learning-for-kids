/** Contrato del motor SQL (sql.js = SQLite real, en un Worker). TS puro. */
export type SqlCell = string | number | null

export interface SqlRows {
  columns: string[]
  rows: SqlCell[][]
  /** Había más filas de las que se muestran (MAX_ROWS). */
  truncated: boolean
}

export interface SqlTable extends SqlRows {
  name: string
}

/** Una instrucción del alumno ya ejecutada. */
export interface SqlStatement extends SqlRows {
  line: number
  sql: string
  /** rows: devolvió una tabla (SELECT) · change: cambió filas · schema: creó o borró tablas. */
  kind: 'rows' | 'change' | 'schema'
  /** Filas agregadas, cambiadas o borradas (solo `change`). */
  changes: number
}

export interface SqlErrorInfo {
  message: string
  line: number | null
  /** Error propio del taller (tiempo agotado); si no, se clasifica por el mensaje de SQLite. */
  code?: string
}

/** Pedido de revisión: datos iniciales + código del alumno + consultas que piden los criterios. */
export interface SqlRequest {
  setup: string
  code: string
  /** Se ejecutan sobre la base que dejó el código del alumno. */
  probes: string[]
  /** Se ejecutan sobre una base recién creada (respuesta esperada). */
  references: string[]
}

export interface SqlInspection {
  before: SqlTable[]
  after: SqlTable[]
  statements: SqlStatement[]
  error: SqlErrorInfo | null
  probes: Record<string, SqlRows | null>
  references: Record<string, SqlRows | null>
}
