import type { ConsoleLine, JsValue } from '../sandbox/runtime'
import type { HttpExchange, HttpMethod, HttpRequest, HttpResponse, ServerDbState, ServerErrorInfo, ServerInfo } from './types'

export interface ServerRuntimeConfig {
  /** Firma de los mensajes con el taller (el código del alumno no la conoce). */
  token: string
  /** Quita red y almacenamiento del Worker antes de arrancar (en tests no hace falta). */
  harden: boolean
  /** Líneas del script antes de la línea 1 del alumno. */
  lineOffset: number
  /** Cantidad de líneas del código del alumno. */
  codeLines: number
  /** Texto que marca los marcos de pila del código del alumno ('blob:' en el Worker). */
  frameMark: string
}

/** Código del alumno envuelto en una función: recibe require, console y process simulados. */
export type StudentProgram = (require: (name: string) => unknown, console: Record<string, (...args: unknown[]) => void>, process: { env: Record<string, string> }) => void

export interface ServerApi {
  info: ServerInfo
  handle(req: HttpRequest): HttpExchange
  /** Tablas de la base + consultas de revisión (null si el servidor no tiene base). */
  db(probes: string[]): ServerDbState | null
  /** La base como archivo (base64), o null sin base. */
  exportDb(): string | null
}

/** Lo mínimo de sql.js que usa el runtime (en el Worker llega por importScripts). */
export interface MiniStatement {
  bind(values: unknown[]): boolean
  step(): boolean
  getColumnNames(): string[]
  get(): unknown[]
  getAsObject(): Record<string, unknown>
  free(): boolean
}
export interface MiniDatabase {
  exec(sql: string): unknown
  prepare(sql: string): MiniStatement
  getRowsModified(): number
  export(): Uint8Array
}
export interface ServerDb {
  engine: { Database: new (data?: Uint8Array) => MiniDatabase }
  /** CREATE TABLE + INSERT con que arranca la base en cada servidor nuevo. */
  setup: string
  /** Base guardada (base64) de un servidor anterior: al reiniciar, la base conserva sus datos. */
  data?: string
}

/**
 * Express simulado. AUTOCONTENIDO: se inyecta con toString() al inicio del script del Worker
 * (y en tests se llama directo). Arranca el programa del alumno una vez (sus arreglos viven
 * mientras el servidor siga encendido) y responde cada petición de forma síncrona.
 */
export function serverRuntime(scope: Record<string, unknown>, student: StudentProgram | null, cfg: ServerRuntimeConfig, sql: ServerDb | null = null): ServerApi {
  type Route = { method: HttpMethod; path: string; parts: string[]; line: number | null; handler: (req: unknown, res: unknown) => unknown }
  type Fail = Error & { tcCode?: string; tcWord?: string }

  const post = typeof scope.postMessage === 'function' ? (scope.postMessage as (m: unknown) => void).bind(scope) : null
  const on = typeof scope.addEventListener === 'function' ? (scope.addEventListener as (t: string, f: (e: { data: unknown }) => void) => void).bind(scope) : null
  if (cfg.harden) {
    // Sin red ni almacenamiento: el servidor del alumno solo puede hablar con el taller.
    const banned = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport', 'indexedDB', 'caches', 'importScripts', 'BroadcastChannel', 'Worker', 'SharedWorker', 'navigator', 'postMessage', 'addEventListener', 'onmessage']
    for (const k of banned) {
      let o: object | null = scope
      while (o) {
        if (Object.prototype.hasOwnProperty.call(o, k))
          try {
            delete (o as Record<string, unknown>)[k]
          } catch {
            /* propiedad fija */
          }
        o = Object.getPrototypeOf(o) as object | null
      }
      try {
        Object.defineProperty(scope, k, { value: undefined, writable: false, configurable: false })
      } catch {
        /* ya bloqueada */
      }
    }
  }

  const lineOf = (stack: string | undefined): number | null => {
    for (const l of (stack ?? '').split('\n')) {
      if (!l.includes(cfg.frameMark)) continue
      const m = /:(\d+):\d+\)?\s*$/.exec(l)
      const n = m ? Number(m[1]) - cfg.lineOffset : 0
      if (n >= 1 && n <= cfg.codeLines) return n
    }
    return null
  }
  const fail = (code: string, message: string, word = ''): Fail => Object.assign(new Error(message), { tcCode: code, tcWord: word })
  const errorInfo = (e: unknown): ServerErrorInfo => {
    const x = (typeof e === 'object' && e !== null ? e : { message: String(e) }) as Partial<Fail> & { stack?: string }
    const out: ServerErrorInfo = { name: x.name ?? 'Error', message: String(x.message ?? ''), line: lineOf(x.stack) }
    if (x.tcCode) out.code = x.tcCode
    if (x.tcWord) out.word = x.tcWord
    return out
  }
  const plain = (v: unknown): JsValue => {
    if (v === undefined) return null
    try {
      return JSON.parse(JSON.stringify(v)) as JsValue
    } catch {
      return String(v)
    }
  }

  // ── console simulado: cada línea recuerda de qué línea del alumno salió ──
  let logs: ConsoleLine[] = []
  const show = (v: unknown): string => {
    if (typeof v === 'string') return v
    try {
      return JSON.stringify(v) ?? String(v)
    } catch {
      return String(v)
    }
  }
  const logger = (level: ConsoleLine['level']) => (...args: unknown[]): void => {
    if (logs.length < 200) logs.push({ level, text: args.map(show).join(' ').slice(0, 500), line: lineOf(new Error().stack) })
  }
  const consoleObj = { log: logger('log'), info: logger('info'), warn: logger('warn'), error: logger('error') }

  // ── express() ──
  const server: ServerInfo = { listening: false, port: null, routes: [], console: [], error: null }
  const routes: Route[] = []
  let parseJson = false
  const JSON_MARK = { tcJson: true }
  const split = (p: string): string[] => p.split('/').filter((s) => s !== '')
  const app: Record<string, unknown> = {}
  const addRoute = (method: HttpMethod) => (path: unknown, handler: unknown): unknown => {
    if (typeof path !== 'string' || !path.startsWith('/')) throw fail('http-ruta-sin-barra', `route must start with /: ${String(path)}`, String(path))
    if (typeof handler !== 'function') throw fail('http-sin-funcion', `handler is not a function: ${path}`, `${method} ${path}`)
    routes.push({ method, path, parts: split(path), line: lineOf(new Error().stack), handler: handler as Route['handler'] })
    server.routes.push({ method, path })
    return app
  }
  app.get = addRoute('GET')
  app.post = addRoute('POST')
  app.put = addRoute('PUT')
  app.delete = addRoute('DELETE')
  app.use = (fn: unknown): unknown => {
    if (fn === JSON_MARK || fn === jsonFn) parseJson = true
    return app
  }
  app.listen = (port: unknown, cb: unknown): unknown => {
    server.listening = true
    server.port = typeof port === 'number' ? port : Number(port) || 3000
    if (typeof cb === 'function') (cb as () => void)()
    return app
  }
  const jsonFn = (): unknown => JSON_MARK
  // express.static("public") sirve los archivos de la página en Node; aquí la página ya la sirve el taller.
  const express = Object.assign(() => app, { json: jsonFn, static: (): unknown => ({ tcStatic: true }) })

  // ── better-sqlite3 simulado: SQLite de verdad (sql.js) con los datos de la lección ──
  const saved = sql?.data ? Uint8Array.from(atob(sql.data), (c) => c.charCodeAt(0)) : undefined
  const base = sql ? new sql.engine.Database(saved) : null
  if (base && !saved && sql?.setup.trim()) base.exec(sql.setup)
  /** La base como archivo (base64): así un servidor nuevo puede seguir con los mismos datos. */
  const dbExport = (): string | null => {
    if (!base) return null
    const bytes = base.export()
    let bin = ''
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return btoa(bin)
  }
  const cellOf = (v: unknown): unknown => (v instanceof Uint8Array ? '[datos]' : v)
  const dbFail = (e: unknown): Fail => ((e as Fail | null)?.tcCode ? (e as Fail) : fail('db-sql', e instanceof Error ? e.message : String(e)))
  // Signos ? fuera de textos y comentarios: cuántos datos espera la consulta.
  const countParams = (text: string): number => text.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*/g, '').split('?').length - 1
  const bindArgs = (text: string, args: unknown[]): unknown[] => {
    const list = args.length === 1 && Array.isArray(args[0]) ? (args[0] as unknown[]) : args
    const need = countParams(text)
    if (list.length !== need) throw fail('db-parametros', `Too ${list.length < need ? 'few' : 'many'} parameter values were provided`, String(need))
    return list.map((v) => {
      if (v === null || typeof v === 'number' || typeof v === 'string') return v
      if (typeof v === 'bigint') return Number(v)
      throw fail('db-tipo', 'SQLite3 can only bind numbers, strings, bigints, buffers, and null', v === undefined ? 'undefined' : typeof v)
    })
  }
  const execute = (db: MiniDatabase, text: string, args: unknown[], mode: 'all' | 'get' | 'run'): unknown => {
    const params = bindArgs(text, args)
    let st: MiniStatement
    try {
      st = db.prepare(text)
    } catch (e) {
      throw dbFail(e)
    }
    try {
      if (mode !== 'run' && st.getColumnNames().length === 0) throw fail('db-sin-datos', 'This statement does not return data. Use run() instead', mode)
      st.bind(params)
      if (mode === 'run') {
        while (st.step()) {
          /* consume las filas */
        }
        const changes = db.getRowsModified()
        const id = db.prepare('SELECT last_insert_rowid()')
        id.step()
        const lastInsertRowid = Number(id.get()[0])
        id.free()
        return { changes, lastInsertRowid }
      }
      const rows: Record<string, unknown>[] = []
      while (st.step()) {
        const o = st.getAsObject()
        for (const k of Object.keys(o)) o[k] = cellOf(o[k])
        rows.push(o)
        if (mode === 'get') break
      }
      return mode === 'get' ? rows[0] : rows
    } catch (e) {
      throw dbFail(e)
    } finally {
      st.free()
    }
  }
  const connection = base
    ? {
        prepare(text: unknown): unknown {
          if (typeof text !== 'string') throw fail('db-sql', 'The "source" argument must be a string')
          // Como better-sqlite3: un error de SQL salta al preparar, no al usar la consulta.
          try {
            base.prepare(text).free()
          } catch (e) {
            throw dbFail(e)
          }
          return {
            all: (...a: unknown[]): unknown => execute(base, text, a, 'all'),
            get: (...a: unknown[]): unknown => execute(base, text, a, 'get'),
            run: (...a: unknown[]): unknown => execute(base, text, a, 'run'),
          }
        },
        exec(text: unknown): unknown {
          try {
            base.exec(String(text))
          } catch (e) {
            throw dbFail(e)
          }
          return connection
        },
        close: (): void => undefined,
      }
    : null
  // new Database("archivo.db") o Database("archivo.db"): siempre la misma base de la lección.
  function Database(): unknown {
    return connection
  }
  function dbState(probes: string[]): ServerDbState | null {
    if (!base) return null
    const read = (text: string): { columns: string[]; rows: unknown[][]; truncated: boolean } => {
      const st = base.prepare(text)
      try {
        const columns = st.getColumnNames()
        const rows: unknown[][] = []
        let truncated = false
        while (st.step()) {
          if (rows.length >= 200) {
            truncated = true
            break
          }
          rows.push(st.get().map(cellOf))
        }
        return { columns, rows, truncated }
      } finally {
        st.free()
      }
    }
    const names = read("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid").rows.map((r) => String(r[0]))
    const tables = names.map((name) => ({ name, ...read(`SELECT * FROM "${name.replace(/"/g, '""')}"`) }))
    const out: Record<string, ReturnType<typeof read> | null> = {}
    for (const q of probes)
      try {
        out[q] = read(q)
      } catch {
        out[q] = null
      }
    return { tables, probes: out } as ServerDbState
  }

  const requireFn = (name: string): unknown => {
    if (name === 'express') return express
    if (name === 'better-sqlite3' && connection) return Database
    throw fail('http-require', `Cannot find module '${String(name)}'`, String(name))
  }

  // ── Arranque: el código de primer nivel corre una sola vez ──
  logs = server.console
  scope.__tcLoops = 0
  try {
    if (student) student(requireFn, consoleObj, { env: {} })
  } catch (e) {
    server.error = errorInfo(e)
  }

  function handle(request: HttpRequest): HttpExchange {
    const ex: HttpExchange = { request, response: null, console: [], error: null }
    logs = ex.console
    if (server.error || !server.listening) {
      ex.error = { name: 'Error', message: 'server not listening', line: null, code: 'http-apagado' }
      return ex
    }
    const [pathname = '/', qs = ''] = request.path.split('?')
    const asked = split(pathname)
    let route: Route | null = null
    let params: Record<string, string> = {}
    for (const r of routes) {
      if (r.method !== request.method || r.parts.length !== asked.length) continue
      const found: Record<string, string> = {}
      const ok = r.parts.every((part, i) => {
        if (part.startsWith(':')) {
          try {
            found[part.slice(1)] = decodeURIComponent(asked[i]!)
          } catch {
            found[part.slice(1)] = asked[i]!
          }
          return true
        }
        return part === asked[i]
      })
      if (ok) {
        route = r
        params = found
        break
      }
    }
    if (!route) {
      ex.response = { status: 404, kind: 'text', body: `Cannot ${request.method} ${pathname}` }
      return ex
    }
    const query: Record<string, string> = {}
    for (const pair of qs.split('&')) {
      if (!pair) continue
      const [k = '', v = ''] = pair.split('=')
      query[decodeURIComponent(k)] = decodeURIComponent(v)
    }
    const req = { method: request.method, path: pathname, url: request.path, params, query, body: parseJson ? (plain(request.body ?? {}) as unknown) : undefined }
    let status = 200
    let sent: HttpResponse | null = null
    const send = (kind: HttpResponse['kind'], body: JsValue): void => {
      if (sent) throw fail('http-doble-respuesta', 'Cannot set headers after they are sent to the client')
      sent = { status, kind, body }
    }
    const res: Record<string, (v?: unknown) => unknown> = {}
    res.status = (n?: unknown): unknown => {
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 100 || n > 599) throw fail('http-estado-invalido', `Invalid status code: ${String(n)}`, String(n))
      status = n
      return res
    }
    res.json = (v?: unknown): unknown => (send(v === undefined ? 'empty' : 'json', plain(v)), res)
    res.send = (v?: unknown): unknown => (send(v === undefined ? 'empty' : typeof v === 'string' ? 'text' : 'json', plain(v)), res)
    res.sendStatus = (n?: unknown): unknown => (res.status!(n), send('text', String(n)), res)
    res.end = (): unknown => (send('empty', null), res)
    scope.__tcLoops = 0
    try {
      route.handler(req, res)
    } catch (e) {
      ex.error = errorInfo(e)
      if (!sent) sent = { status: 500, kind: 'text', body: 'Internal Server Error' }
    }
    if (!sent && !ex.error) ex.error = { name: 'Error', message: 'no response', line: route.line, code: 'http-sin-respuesta', word: `${route.method} ${route.path}` }
    ex.response = sent
    return ex
  }

  if (post && on) {
    on('message', (e) => {
      const d = e.data as { token?: unknown; type?: unknown; id?: unknown; request?: HttpRequest; probes?: unknown } | null
      if (!d || d.token !== cfg.token) return
      if (d.type === 'db') {
        let state: ServerDbState | null = null
        try {
          state = dbState(Array.isArray(d.probes) ? d.probes.filter((q): q is string => typeof q === 'string') : [])
        } catch {
          state = null
        }
        return post({ token: cfg.token, type: 'db', id: d.id, state })
      }
      if (d.type === 'export') return post({ token: cfg.token, type: 'export', id: d.id, data: dbExport() })
      if (d.type !== 'request' || !d.request) return
      let exchange: HttpExchange
      try {
        exchange = handle(d.request)
      } catch (err) {
        exchange = { request: d.request, response: null, console: [], error: errorInfo(err) }
      }
      post({ token: cfg.token, type: 'response', id: d.id, exchange })
    })
    post({ token: cfg.token, type: 'ready', info: server })
  }
  return { info: server, handle, db: dbState, exportDb: dbExport }
}
