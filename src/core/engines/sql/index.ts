import type { RunResult } from '../types'
import { inspectInWorker } from './host'
import { sqlError } from './errors'
import type { SqlInspection, SqlRequest } from './types'

export { inspectSqlWith, MAX_ROWS } from './run'
export { diffTable, type TableDiff, type RowChange } from './diff'
export { sqlError } from './errors'
export { SQL_TIMEOUT_MS, timedOut } from './host'
export type { SqlCell, SqlRows, SqlTable, SqlStatement, SqlErrorInfo, SqlRequest, SqlInspection } from './types'

/** Inspector SQL. En la app: un Worker por revisión. Los tests lo cambian por sql.js en proceso. */
export type SqlInspector = (request: SqlRequest) => Promise<SqlInspection>
let inspector: SqlInspector = inspectInWorker
export function setSqlInspector(next: SqlInspector): void {
  inspector = next
}
export const inspectSql: SqlInspector = (request) => inspector(request)

/** Motor sin interfaz: SQL solo corre en su Worker, así que aquí no hay nada que revisar. */
export function runSql(): RunResult {
  return { output: [], trace: [], error: null, frames: [], stage: null }
}

/** Une la revisión con el resultado: el primer error, ya traducible. */
export function withSql(base: RunResult, ins: SqlInspection): RunResult {
  return { ...base, error: ins.error ? sqlError(ins.error) : base.error, sql: ins }
}
