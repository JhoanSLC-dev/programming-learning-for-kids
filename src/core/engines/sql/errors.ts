import type { EngineError } from '../types'
import type { SqlErrorInfo } from './types'

/** Mensajes de SQLite → códigos del Traductor Humano ({word}: el primer dato del mensaje). */
const RULES: { re: RegExp; code: string }[] = [
  { re: /^no such table: (.+)$/, code: 'sql-tabla' },
  { re: /^no such column: (.+)$/, code: 'sql-columna' },
  { re: /^near "(.+?)": syntax error$/, code: 'sql-sintaxis' },
  { re: /^incomplete input$/, code: 'sql-incompleto' },
  { re: /^unrecognized token: "(.+)"$/, code: 'sql-simbolo' },
  { re: /^table "?(.+?)"? already exists$/, code: 'sql-ya-existe' },
  { re: /^UNIQUE constraint failed: (.+)$/, code: 'sql-repetido' },
  { re: /^NOT NULL constraint failed: (.+)$/, code: 'sql-vacio' },
  { re: /^table (\S+) has \d+ columns but \d+ values were supplied$/, code: 'sql-valores' },
  { re: /^(\d+) values for \d+ columns$/, code: 'sql-valores' },
  { re: /^ambiguous column name: (.+)$/, code: 'sql-ambigua' },
  { re: /^no such function: (.+)$/, code: 'sql-funcion' },
  { re: /^misuse of aggregate(?: function)?:? ?(.*)$/, code: 'sql-agregado' },
]

export function sqlError(e: SqlErrorInfo): EngineError {
  const where = e.line ? `En la línea ${e.line}` : 'En tu código'
  if (e.code) return { code: e.code, line: e.line, raw: e.message, data: { where, word: '' } }
  for (const { re, code } of RULES) {
    const m = re.exec(e.message)
    if (!m) continue
    // «t.nombre» → «nombre» (la columna repetida o vacía).
    const word = code === 'sql-repetido' || code === 'sql-vacio' ? (m[1] ?? '').replace(/^.*\./, '') : (m[1] ?? '')
    return { code, line: e.line, raw: e.message, data: { where, word } }
  }
  return { code: 'sql-otro', line: e.line, raw: e.message, data: { where, word: '' } }
}
