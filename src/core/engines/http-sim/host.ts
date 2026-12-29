import { z } from 'zod'
import { protectLoops } from '../sandbox/js-tools'
import sqlJsUrl from 'sql.js/dist/sql-wasm-browser.js?url'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import { serverRuntime, type ServerRuntimeConfig } from './runtime'
import { HTTP_METHODS, type HttpExchange, type HttpRequest, type ServerDbState, type ServerErrorInfo, type ServerInfo } from './types'

/** Opciones del servidor: `db` = datos iniciales de su base (better-sqlite3 simulado con sql.js). */
export interface ServerOptions {
  db?: string
  /** Base guardada (base64) de un servidor anterior: reiniciar no borra la base. */
  dbData?: string
}

/** Tiempo máximo para arrancar o responder una petición (bucles muy largos, recursión). */
export const SERVER_TIMEOUT_MS = 2000

const randomToken = (): string => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

/**
 * Script del Worker: el runtime (autocontenido) + el código del alumno como función
 * declarada al final (se eleva, así el runtime ya quitó la red antes de llamarla).
 * `offset`: líneas antes de la línea 1 del alumno, para traducir números de línea.
 */
export function buildServerScript(code: string, token: string, opts: ServerOptions & { sqlJs?: string; wasm?: string } = {}): { script: string; offset: number } {
  const cfg = (lineOffset: number): ServerRuntimeConfig => ({ token, harden: true, lineOffset, codeLines: code.split('\n').length, frameMark: 'blob:' })
  const start = (offset: number): string => `(${serverRuntime.toString()})(self, typeof __tcStudent === "function" ? __tcStudent : null, ${JSON.stringify(cfg(offset))}`
  // Con base: sql.js se carga ANTES de que el runtime quite la red (necesita traer su wasm).
  const head = (offset: number): string =>
    (opts.db === undefined
      ? `${start(offset)});`
      : `importScripts(${JSON.stringify(opts.sqlJs)});initSqlJs({locateFile:function(){return ${JSON.stringify(opts.wasm)}}}).then(function(SQL){${start(offset)},{engine:SQL,setup:${JSON.stringify(opts.db)}${opts.dbData ? `,data:${JSON.stringify(opts.dbData)}` : ''}});});`) +
    `\nfunction __tcStudent(require, console, process) {\n`
  const offset = head(0).split('\n').length - 1
  // El contador anti-bucles vive en el Worker: el runtime lo reinicia antes de cada petición.
  const body = protectLoops(code).replace(/^var __tcLoops=0;/, '')
  return { script: `${head(offset)}${body}\n}\n`, offset }
}

const Line = z.object({ level: z.enum(['log', 'info', 'warn', 'error']), text: z.string(), line: z.number().nullable() })
const Err = z.object({ name: z.string(), message: z.string(), line: z.number().nullable(), code: z.string().optional(), word: z.string().optional() })
const Method = z.enum(HTTP_METHODS as [HttpRequest['method'], ...HttpRequest['method'][]])
const Request = z.object({ method: Method, path: z.string(), body: z.json().optional() })
const Info = z.object({
  listening: z.boolean(),
  port: z.number().nullable(),
  routes: z.array(z.object({ method: Method, path: z.string() })),
  console: z.array(Line),
  error: Err.nullable(),
})
const Exchange = z.object({
  request: Request,
  response: z.object({ status: z.number(), body: z.json(), kind: z.enum(['json', 'text', 'empty']) }).nullable(),
  console: z.array(Line),
  error: Err.nullable(),
})
const Cell = z.union([z.string(), z.number(), z.null()])
const Rows = z.object({ columns: z.array(z.string()), rows: z.array(z.array(Cell)), truncated: z.boolean() })
const DbState = z.object({ tables: z.array(Rows.extend({ name: z.string() })), probes: z.record(z.string(), Rows.nullable()) })
const WorkerMessage = z.discriminatedUnion('type', [
  z.object({ type: z.literal('db'), token: z.string(), id: z.number(), state: DbState.nullable() }),
  z.object({ type: z.literal('export'), token: z.string(), id: z.number(), data: z.string().nullable() }),
  z.object({ type: z.literal('ready'), token: z.string(), info: Info }),
  z.object({ type: z.literal('response'), token: z.string(), id: z.number(), exchange: Exchange }),
])

const timeoutError = (): ServerErrorInfo => ({ name: 'Error', message: 'timeout', line: null, code: 'http-tiempo' })

/**
 * Un servidor encendido = un Worker propio (sin red ni almacenamiento). Sus datos en memoria
 * duran hasta stop(): reiniciar el servidor los borra, como en Node de verdad.
 * Los mensajes llevan token y se validan con Zod.
 */
export class ServerHost {
  readonly ready: Promise<ServerInfo>
  private worker: Worker | null
  private readonly url: string
  private readonly token = randomToken()
  private readonly pending = new Map<number, (ex: HttpExchange) => void>()
  private readonly pendingDb = new Map<number, (state: ServerDbState | null) => void>()
  private readonly pendingExport = new Map<number, (data: string | null) => void>()
  private seq = 0
  private info: ServerInfo | null = null

  constructor(code: string, opts: ServerOptions = {}) {
    const abs = (u: string): string => new URL(u, location.href).href
    const { script, offset } = buildServerScript(code, this.token, { ...opts, sqlJs: abs(sqlJsUrl), wasm: abs(wasmUrl) })
    this.url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }))
    const worker = new Worker(this.url)
    this.worker = worker
    const codeLines = code.split('\n').length
    this.ready = new Promise<ServerInfo>((resolve) => {
      const done = (info: ServerInfo): void => {
        clearTimeout(timer)
        this.info = info
        resolve(info)
      }
      const fallback = (error: ServerErrorInfo): ServerInfo => ({ listening: false, port: null, routes: [], console: [], error })
      // Con base de datos el arranque incluye cargar SQLite (la primera vez tarda un poco más).
      const timer = setTimeout(() => {
        this.stop()
        done(fallback(timeoutError()))
      }, opts.db === undefined ? SERVER_TIMEOUT_MS : SERVER_TIMEOUT_MS + 6000)
      // Errores de sintaxis: el navegador no llega a ejecutar el script y avisa aquí con la línea.
      worker.addEventListener('error', (e: ErrorEvent) => {
        e.preventDefault()
        const m = /(\w*Error):\s*(.*)$/.exec(e.message ?? '')
        const line = e.lineno - offset
        this.stop()
        done(fallback({ name: m?.[1] ?? 'SyntaxError', message: m?.[2] ?? e.message ?? '', line: line >= 1 && line <= codeLines ? line : null }))
      })
      worker.addEventListener('message', (e: MessageEvent) => {
        const parsed = WorkerMessage.safeParse(e.data)
        if (!parsed.success || parsed.data.token !== this.token) return
        const msg = parsed.data
        if (msg.type === 'ready') done(msg.info)
        else if (msg.type === 'db') {
          this.pendingDb.get(msg.id)?.(msg.state)
          this.pendingDb.delete(msg.id)
        } else if (msg.type === 'export') {
          this.pendingExport.get(msg.id)?.(msg.data)
          this.pendingExport.delete(msg.id)
        } else {
          this.pending.get(msg.id)?.(msg.exchange)
          this.pending.delete(msg.id)
        }
      })
    })
  }

  get alive(): boolean {
    return this.worker !== null
  }

  /** Envía una petición. Si el servidor tarda demasiado, se apaga y la respuesta trae el error. */
  async request(request: HttpRequest): Promise<HttpExchange> {
    await this.ready
    const worker = this.worker
    if (!worker) return { request, response: null, console: [], error: this.info?.error ?? { name: 'Error', message: 'stopped', line: null, code: 'http-apagado' } }
    const id = ++this.seq
    return new Promise<HttpExchange>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        this.stop()
        resolve({ request, response: null, console: [], error: timeoutError() })
      }, SERVER_TIMEOUT_MS)
      this.pending.set(id, (ex) => {
        clearTimeout(timer)
        resolve(ex)
      })
      worker.postMessage(JSON.parse(JSON.stringify({ token: this.token, type: 'request', id, request })))
    })
  }

  /** Cómo están las tablas ahora (y las consultas pedidas). null: sin base o el servidor no responde. */
  db(probes: string[] = []): Promise<ServerDbState | null> {
    return this.ask(this.pendingDb, { type: 'db', probes: [...probes] })
  }
  /** La base como archivo (base64), para que un servidor nuevo siga con los mismos datos. */
  exportDb(): Promise<string | null> {
    return this.ask(this.pendingExport, { type: 'export' })
  }
  private async ask<T>(waiting: Map<number, (v: T | null) => void>, msg: Record<string, unknown>): Promise<T | null> {
    await this.ready
    const worker = this.worker
    if (!worker) return null
    const id = ++this.seq
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        waiting.delete(id)
        resolve(null)
      }, SERVER_TIMEOUT_MS)
      waiting.set(id, (v) => {
        clearTimeout(timer)
        resolve(v)
      })
      worker.postMessage({ ...msg, token: this.token, id })
    })
  }

  stop(): void {
    this.worker?.terminate()
    this.worker = null
    URL.revokeObjectURL(this.url)
  }
}
