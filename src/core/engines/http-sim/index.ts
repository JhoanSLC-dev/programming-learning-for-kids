import type { EngineError, RunResult } from '../types'
import { classifyJsError } from '../sandbox/js-tools'
import { sqlError } from '../sql/errors'
import { ServerHost, type ServerOptions } from './host'
import type { HttpInspection, HttpRequest, ServerErrorInfo } from './types'
import type { PageServer } from '../sandbox/host'

export { ServerHost, buildServerScript, SERVER_TIMEOUT_MS, type ServerOptions } from './host'
export { serverRuntime, type ServerRuntimeConfig, type StudentProgram, type ServerApi, type ServerDb, type MiniDatabase } from './runtime'
export { HTTP_METHODS, type HttpMethod, type HttpRequest, type HttpResponse, type HttpExchange, type HttpInspection, type ServerInfo, type ServerErrorInfo, type ServerDbState } from './types'

/** Caso de revisión: peticiones en orden sobre un servidor recién encendido. */
export interface ServerCase {
  id: string
  requests: HttpRequest[]
}

/** Error del servidor → código del Traductor Humano. */
export function serverError(e: ServerErrorInfo): EngineError {
  if (!e.code) return classifyJsError(e.name, e.message, e.line)
  // Error de SQLite dentro de una ruta: mismo Traductor que la Etapa 6, con la línea del servidor.
  if (e.code === 'db-sql') return sqlError({ message: e.message, line: e.line })
  return { code: e.code, line: e.line, raw: `${e.name}: ${e.message}`.slice(0, 300), data: { where: e.line ? `En la línea ${e.line}` : 'En tu código', word: e.word ?? '' } }
}

/** Revisión en Workers: uno para el arranque y uno nuevo por caso (cada caso empieza sin datos previos). */
/** Revisión: `db` = datos iniciales de la base; `probes` = consultas sobre la base al terminar cada caso. */
export interface ServerInspectOptions extends ServerOptions {
  probes?: string[]
}
async function inspectInWorkers(code: string, cases: ServerCase[], opts: ServerInspectOptions = {}): Promise<HttpInspection> {
  const boot = new ServerHost(code, opts)
  const server = await boot.ready
  boot.stop()
  const out: HttpInspection = { server, cases: {} }
  if (server.error) return out
  if (opts.db !== undefined) out.db = {}
  for (const c of cases) {
    const host = new ServerHost(code, opts)
    const list = []
    for (const r of c.requests) list.push(await host.request(r))
    const state = out.db ? await host.db(opts.probes) : null
    if (out.db && state) out.db[c.id] = state
    host.stop()
    out.cases[c.id] = list
  }
  return out
}

/** Inspector del servidor. En la app: Workers. Los tests lo cambian por uno en proceso. */
export type ServerInspector = (code: string, cases: ServerCase[], opts?: ServerInspectOptions) => Promise<HttpInspection>
let inspector: ServerInspector = inspectInWorkers
export function setServerInspector(next: ServerInspector): void {
  inspector = next
}
export const inspectServer: ServerInspector = (code, cases, opts) => inspector(code, cases, opts)

/** Servidor para los fetch de una página (Etapa 7). En la app: un Worker; los tests lo cambian. */
export type PageServerFactory = (code: string, opts: ServerOptions) => PageServer
let pageFactory: PageServerFactory = (code, opts) => new ServerHost(code, opts)
export function setPageServerFactory(next: PageServerFactory): void {
  pageFactory = next
}
export const startPageServer: PageServerFactory = (code, opts) => pageFactory(code, opts)

/** Motor sin interfaz: el servidor nunca corre aquí (solo en su Worker), así que no hay nada que revisar. */
export function runHttp(): RunResult {
  return { output: [], trace: [], error: null, frames: [], stage: null }
}

/** Une la revisión con el resultado: consola del servidor como salida y el primer error. */
export function withServer(base: RunResult, ins: HttpInspection): RunResult {
  const exchanges = Object.values(ins.cases).flat()
  const first = ins.server.error ?? exchanges.find((x) => x.error)?.error ?? null
  const output = [...ins.server.console, ...exchanges.flatMap((x) => x.console)].map((l) => ({ text: l.text, line: l.line ?? 0 }))
  return { ...base, output, error: first ? serverError(first) : base.error, http: ins }
}
