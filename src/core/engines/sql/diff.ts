import type { SqlCell, SqlTable } from './types'

export type RowChange = 'new' | 'changed' | 'deleted' | null
export interface TableDiff {
  columns: string[]
  rows: SqlCell[][]
  marks: RowChange[]
  changedCells: boolean[][]
  isNew: boolean
}

const unique = (keys: string[]): boolean => new Set(keys).size === keys.length

/**
 * Qué cambió en una tabla: filas nuevas, cambiadas y borradas (las borradas van al final).
 * Si la primera columna identifica cada fila (como un id), un UPDATE se ve como «cambió».
 */
export function diffTable(before: SqlTable | undefined, after: SqlTable): TableDiff {
  const none = { columns: after.columns, rows: after.rows, changedCells: after.rows.map((r) => r.map(() => false)) }
  if (!before) return { ...none, marks: after.rows.map(() => 'new'), isNew: true }
  if (before.columns.join() !== after.columns.join()) return { ...none, marks: after.rows.map(() => null), isNew: false }
  const json = (r: SqlCell[]): string => JSON.stringify(r)
  const id = (r: SqlCell[]): string => JSON.stringify(r[0] ?? null)
  const byId = unique(before.rows.map(id)) && unique(after.rows.map(id))
  const key = byId ? id : json
  const old = new Map(before.rows.map((r) => [key(r), r]))
  const seen = new Set<string>()
  const rows: SqlCell[][] = []
  const marks: RowChange[] = []
  const changedCells: boolean[][] = []
  for (const r of after.rows) {
    const prev = old.get(key(r))
    seen.add(key(r))
    rows.push(r)
    marks.push(!prev ? 'new' : json(prev) === json(r) ? null : 'changed')
    changedCells.push(r.map((c, i) => !!prev && prev[i] !== c))
  }
  for (const r of before.rows)
    if (!seen.has(key(r))) {
      rows.push(r)
      marks.push('deleted')
      changedCells.push(r.map(() => false))
    }
  return { columns: after.columns, rows, marks, changedCells, isNew: false }
}
