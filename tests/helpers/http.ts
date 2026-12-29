import { protectLoops } from '@/core/engines/sandbox'
import { serverRuntime, type MiniDatabase, type ServerApi, type ServerDb, type ServerErrorInfo, type ServerInspector, type StudentProgram } from '@/core/engines/http-sim'
import { loadSql } from './sql'

/**
 * Servidor en proceso para los tests (en la app corre en un Worker sin red).
 * Mismo runtime que el Worker; solo cambia cómo se carga el código del alumno.
 * `db`: sql.js ya cargado + datos iniciales (lecciones con base de datos).
 */
export function bootServer(code: string, db: ServerDb | null = null): ServerApi {
  const body = protectLoops(code).replace(/^var __tcLoops=0;/, '')
  let program: StudentProgram | null = null
  let syntax: ServerErrorInfo | null = null
  try {
    program = new Function('require', 'console', 'process', body) as StudentProgram
  } catch (e) {
    syntax = { name: 'SyntaxError', message: e instanceof Error ? e.message : String(e), line: null }
  }
  // El contador anti-bucles del alumno es global (como en el Worker).
  const scope = {
    set __tcLoops(v: number) {
      ;(globalThis as Record<string, unknown>).__tcLoops = v
    },
  }
  // new Function agrega 2 líneas antes del cuerpo.
  const api = serverRuntime(scope, program, { token: 't', harden: false, lineOffset: 2, codeLines: code.split('\n').length, frameMark: '<anonymous>' }, db)
  if (syntax) api.info.error = syntax
  return api
}

/** sql.js en proceso con los datos iniciales de la lección. */
export async function serverDb(setup: string): Promise<ServerDb> {
  const SQL = await loadSql()
  return { engine: SQL as unknown as { Database: new () => MiniDatabase }, setup }
}

export const nodeServerInspector: ServerInspector = async (code, cases, opts = {}) => {
  const db = opts.db === undefined ? null : await serverDb(opts.db)
  const server = bootServer(code, db).info
  const out: Awaited<ReturnType<ServerInspector>> = { server, cases: {} }
  if (server.error) return out
  if (db) out.db = {}
  for (const c of cases) {
    const api = bootServer(code, db)
    out.cases[c.id] = c.requests.map((r) => api.handle(r))
    const state = api.db(opts.probes ?? [])
    if (out.db && state) out.db[c.id] = state
  }
  return out
}
