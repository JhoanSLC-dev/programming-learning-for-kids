import type { Database, SqlJsStatic, SqlValue, Statement } from 'sql.js'
import type { SqlCell, SqlErrorInfo, SqlInspection, SqlRequest, SqlRows, SqlStatement, SqlTable } from './types'

/** Filas como máximo por tabla o resultado (una consulta enorme no congela la pantalla). */
export const MAX_ROWS = 200

const cellOf = (v: SqlValue): SqlCell => (v instanceof Uint8Array ? '[datos]' : v)
const messageOf = (e: unknown): string => (e instanceof Error ? e.message : String(e))

function read(st: Statement): SqlRows {
  const columns = st.getColumnNames()
  const rows: SqlCell[][] = []
  let truncated = false
  while (st.step()) {
    if (rows.length >= MAX_ROWS) {
      truncated = true
      break
    }
    rows.push(st.get().map(cellOf))
  }
  return { columns, rows, truncated }
}

function query(db: Database, sql: string): SqlRows {
  const st = db.prepare(sql)
  try {
    return read(st)
  } finally {
    st.free()
  }
}

const tryQuery = (db: Database, sql: string): SqlRows | null => {
  try {
    return query(db, sql)
  } catch {
    return null
  }
}

/** Tablas del alumno en el orden en que se crearon. */
function tables(db: Database): SqlTable[] {
  const names = query(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid").rows.map((r) => String(r[0]))
  return names.map((name) => ({ name, ...query(db, `SELECT * FROM "${name.replace(/"/g, '""')}"`) }))
}

/** Salta espacios y comentarios: dónde empieza de verdad la siguiente instrucción. */
const skipBlank = (code: string, from: number): number => from + (/^(?:\s+|--[^\n]*|\/\*[\s\S]*?\*\/)*/.exec(code.slice(from))?.[0].length ?? 0)
const lineAt = (code: string, i: number): number => code.slice(0, i).split('\n').length

/** Con «near "X"», la línea es la de X (puede estar más abajo que el inicio de la instrucción). */
function errorAt(code: string, start: number, message: string): SqlErrorInfo {
  const near = /near "([^"]+)"/.exec(message)?.[1]
  const at = near ? code.indexOf(near, start) : -1
  return { message, line: lineAt(code, at >= 0 ? at : start) }
}

function runStudent(db: Database, code: string): { statements: SqlStatement[]; error: SqlErrorInfo | null } {
  const statements: SqlStatement[] = []
  let pos = 0
  try {
    for (const st of db.iterateStatements(code)) {
      const text = st.getSQL()
      const found = code.indexOf(text, pos)
      const start = skipBlank(code, found >= 0 ? found : pos)
      pos = found >= 0 ? found + text.length : pos
      try {
        const rows = read(st)
        const sql = (found >= 0 ? code.slice(start, pos) : text).trim()
        const kind = rows.columns.length > 0 ? 'rows' : /^(CREATE|DROP|ALTER)\b/i.test(sql) ? 'schema' : 'change'
        statements.push({ ...rows, line: lineAt(code, start), sql, kind, changes: kind === 'change' ? db.getRowsModified() : 0 })
      } catch (e) {
        return { statements, error: errorAt(code, start, messageOf(e)) }
      }
    }
  } catch (e) {
    return { statements, error: errorAt(code, skipBlank(code, pos), messageOf(e)) }
  }
  return { statements, error: null }
}

/** Ejecuta la revisión completa con sql.js ya cargado (en el Worker o, en tests, en proceso). */
export function inspectSqlWith(SQL: SqlJsStatic, req: SqlRequest): SqlInspection {
  const db = new SQL.Database()
  const ref = new SQL.Database()
  try {
    db.exec(req.setup)
    ref.exec(req.setup)
    const before = tables(db)
    const { statements, error } = runStudent(db, req.code)
    return {
      before,
      after: tables(db),
      statements,
      error,
      probes: Object.fromEntries(req.probes.map((q) => [q, tryQuery(db, q)])),
      references: Object.fromEntries(req.references.map((q) => [q, tryQuery(ref, q)])),
    }
  } finally {
    db.close()
    ref.close()
  }
}
