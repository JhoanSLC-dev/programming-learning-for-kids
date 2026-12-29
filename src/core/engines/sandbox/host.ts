import { buildLiveSrcdoc, buildSrcdoc } from './bootstrap'
import { parseChildMessage } from './protocol'
import type { DomQuery, DomSnapshot, TreeNode } from './collect'
import type { ConsoleLine, JsErrorInfo, JsRun, JsValue, RuntimeConfig, ScenarioStep } from './runtime'
import type { HttpExchange, HttpRequest, HttpResponse, ServerDbState } from '../http-sim/types'

export interface SandboxHandlers {
  onTree?: (tree: TreeNode[]) => void
  onHover?: (line: number | null, node: number | null) => void
  onNotice?: (kind: 'link' | 'form', text: string) => void
  onConsole?: (line: ConsoleLine) => void
  onJsError?: (error: JsErrorInfo) => void
  onState?: (state: Record<string, JsValue>) => void
  onStorage?: (storage: Record<string, string>) => void
  /** La página hizo fetch: responde el servidor simulado (null = sin servidor, como sin red). */
  onFetch?: (request: HttpRequest) => Promise<HttpResponse | null>
}
/** Servidor que responde los fetch de la página (en la app, un ServerHost; en tests, uno en proceso). */
export interface PageServer {
  request(request: HttpRequest): Promise<HttpExchange>
  db(probes?: string[]): Promise<ServerDbState | null>
  stop(): void
}
export interface FrameSnapshot {
  dom: DomSnapshot
  js: JsRun | null
  /** Con servidor: cómo quedó su base de datos. */
  db?: ServerDbState | null
}

const randomToken = (): string => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

/**
 * Dueño de un <iframe sandbox="allow-scripts"> (sin allow-same-origin: el código del alumno
 * no puede tocar la app).
 * - render(): HTML/CSS. El iframe se crea una vez y se repinta por postMessage (sin parpadeo).
 * - load(): con JavaScript. Cada carga es un documento nuevo con su propio token, así los
 *   mensajes de una carga anterior se descartan solos.
 */
export class SandboxHost {
  private el: HTMLIFrameElement
  private token = randomToken()
  private mode: 'static' | 'live' = 'static'
  private ready = false
  private queue: Record<string, unknown>[] = []
  private nextId = 1
  private readonly pending = new Map<number, (msg: unknown) => void>()
  private loadedWaiters: (() => void)[] = []
  /** fetch en curso y cuándo fue la última actividad de red (para esperar a que la página termine). */
  private inflight = 0
  private lastNet = 0
  private readonly listener = (e: MessageEvent): void => this.receive(e)

  constructor(container: HTMLElement, private readonly handlers: SandboxHandlers = {}, title = 'Vista previa de tu página') {
    this.el = document.createElement('iframe')
    this.el.setAttribute('sandbox', 'allow-scripts')
    this.el.setAttribute('referrerpolicy', 'no-referrer')
    this.el.title = title
    this.el.srcdoc = buildSrcdoc(this.token)
    window.addEventListener('message', this.listener)
    container.append(this.el)
  }
  /** El iframe actual (con JavaScript, cada carga lo reemplaza por uno nuevo). */
  get frame(): HTMLIFrameElement {
    return this.el
  }

  private send(msg: Record<string, unknown>): void {
    if (!this.ready) {
      // Antes de 'ready' solo importa el último render (más lo demás en orden).
      if (msg.type === 'render') this.queue = this.queue.filter((m) => m.type !== 'render')
      this.queue.push(msg)
      return
    }
    // Copia simple: los datos pueden venir envueltos por la reactividad de la app y postMessage no los clona.
    this.frame.contentWindow?.postMessage(JSON.parse(JSON.stringify({ ...msg, token: this.token })), '*')
  }

  private receive(e: MessageEvent): void {
    if (e.source !== this.frame.contentWindow) return
    const msg = parseChildMessage(e.data, this.token)
    if (!msg) return
    const h = this.handlers
    switch (msg.type) {
      case 'ready':
        this.ready = true
        for (const m of this.queue.splice(0)) this.send(m)
        break
      case 'rendered':
        h.onTree?.(msg.tree)
        break
      case 'hover':
        h.onHover?.(msg.line, msg.node)
        break
      case 'notice':
        h.onNotice?.(msg.kind, msg.text)
        break
      case 'snapshot':
      case 'acted':
        this.pending.get(msg.id)?.(msg)
        this.pending.delete(msg.id)
        break
      case 'loaded':
        for (const f of this.loadedWaiters.splice(0)) f()
        break
      case 'console':
        h.onConsole?.(msg.line)
        break
      case 'jserror':
        h.onJsError?.(msg.error)
        break
      case 'state':
        h.onState?.(msg.data)
        break
      case 'storage':
        h.onStorage?.(msg.data)
        break
      case 'fetch':
        void this.serve(msg.id, msg.request)
        break
    }
  }

  private async serve(id: number, request: HttpRequest): Promise<void> {
    const token = this.token
    this.inflight++
    this.lastNet = Date.now()
    let response: HttpResponse | null = null
    try {
      response = (await this.handlers.onFetch?.(request)) ?? null
    } catch {
      response = null
    }
    this.inflight--
    this.lastNet = Date.now()
    // La respuesta de una carga anterior ya no le sirve a nadie.
    if (token === this.token) this.send({ type: 'fetched', id, response })
  }
  /** Espera a que la página termine de hablar con su servidor (y de pintar lo que recibió). */
  async idle(maxMs = 5000): Promise<void> {
    const start = Date.now()
    while (Date.now() - start < maxMs) {
      await new Promise((r) => setTimeout(r, 40))
      if (this.inflight <= 0 && Date.now() - this.lastNet >= 120) return
    }
  }

  private reset(srcdoc: (token: string) => string, mode: 'static' | 'live'): void {
    this.token = randomToken()
    this.mode = mode
    this.ready = false
    this.queue = []
    for (const f of this.pending.values()) f(null)
    this.pending.clear()
    // Un iframe nuevo por carga: nada del documento anterior (temporizadores, eventos) sobrevive,
    // y el navegador lo pinta siempre (reasignar srcdoc al instante a veces lo deja en blanco).
    const next = this.el.cloneNode(false) as HTMLIFrameElement
    next.removeAttribute('srcdoc')
    next.srcdoc = srcdoc(this.token)
    this.el.replaceWith(next)
    this.el = next
  }

  render(html: string): void {
    if (this.mode === 'live') this.reset(buildSrcdoc, 'static')
    this.send({ type: 'render', html })
  }
  /** Carga un documento con JavaScript. Resuelve cuando terminó de cargar (o al vencer el tiempo). */
  load(doc: string, cfg: RuntimeConfig, timeoutMs = 4000): Promise<void> {
    this.loadedWaiters = []
    const done = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('sandbox-timeout')), timeoutMs)
      this.loadedWaiters.push(() => {
        clearTimeout(timer)
        resolve()
      })
    })
    this.reset((token) => buildLiveSrcdoc(token, doc, cfg), 'live')
    return done
  }
  highlight(target: { line: number } | { node: number } | null): void {
    this.send({ type: 'highlight', ...(target ?? {}) })
  }
  setXray(on: boolean): void {
    this.send({ type: 'xray', on })
  }

  private request<T>(msg: Record<string, unknown>, timeoutMs: number): Promise<T> {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error('sandbox-timeout'))
      }, timeoutMs)
      this.pending.set(id, (m) => {
        clearTimeout(timer)
        if (m === null) reject(new Error('sandbox-reset'))
        else resolve(m as T)
      })
      this.send({ ...msg, id })
    })
  }
  /** Pide al iframe el DOM, los estilos computados y (con JS) lo que vio el runtime. */
  async inspect(queries: DomQuery[], timeoutMs = 4000): Promise<FrameSnapshot> {
    const m = await this.request<{ data: DomSnapshot; js?: JsRun | null }>({ type: 'inspect', queries }, timeoutMs)
    return { dom: m.data, js: m.js ?? null }
  }
  /** Ejecuta una acción de escenario (clic o escribir) dentro del iframe. */
  async act(step: Exclude<ScenarioStep, { do: 'reload' }>, timeoutMs = 3000): Promise<boolean> {
    return (await this.request<{ ok: boolean }>({ type: 'act', step }, timeoutMs)).ok
  }
  destroy(): void {
    window.removeEventListener('message', this.listener)
    this.pending.clear()
    this.loadedWaiters = []
    this.frame.remove()
  }
}

export interface InspectScenario {
  key: string
  steps: ScenarioStep[]
  queries: DomQuery[]
}
export interface InspectRequest {
  queries: DomQuery[]
  /**
   * Solo para documentos con JavaScript. `server`: enciende un servidor nuevo (con su base inicial)
   * para la carga y para cada escenario; recargar la página conserva el mismo servidor.
   */
  js?: { code: string; storage: Record<string, string>; watch: string[]; scenarios: InspectScenario[]; server?: { start: () => PageServer; probes: string[] } }
}
export interface Inspection {
  dom: DomSnapshot
  js?: JsRun & { db?: ServerDbState | null; scenarios: Record<string, FrameSnapshot & { missing: string[] }> }
}

function hiddenHost(handlers: SandboxHandlers = {}): { host: SandboxHost; dispose: () => void } {
  const box = document.createElement('div')
  box.setAttribute('aria-hidden', 'true')
  box.style.cssText = 'position:fixed;left:-20000px;top:0;width:1024px;height:768px;visibility:hidden;pointer-events:none'
  document.body.append(box)
  const host = new SandboxHost(box, handlers, 'Revisión de criterios')
  host.frame.style.cssText = 'width:1024px;height:768px;border:0'
  host.frame.tabIndex = -1
  return {
    host,
    dispose: () => {
      host.destroy()
      box.remove()
    },
  }
}

/**
 * Revisión sin interfaz en un iframe oculto de 1024 px (se destruye al terminar).
 * Con JavaScript: carga la página, la inspecciona y luego juega cada escenario en una carga
 * nueva con el localStorage inicial (un "recargar" conserva el localStorage de ese momento).
 */
export async function inspectInHiddenFrame(html: string, req: InspectRequest): Promise<Inspection> {
  let live: PageServer | null = null
  const { host, dispose } = hiddenHost({ onFetch: async (r) => (live ? (await live.request(r)).response : null) })
  const serverCfg = req.js?.server
  const fresh = (): void => {
    live?.stop()
    live = serverCfg ? serverCfg.start() : null
  }
  const dbNow = async (): Promise<ServerDbState | null | undefined> => (live ? await live.db(serverCfg?.probes ?? []) : undefined)
  try {
    if (!req.js) {
      host.render(html)
      return { dom: (await host.inspect(req.queries)).dom }
    }
    const { code, storage, watch } = req.js
    fresh()
    await host.load(html, { js: code, storage, watch })
    await host.idle()
    const base = await host.inspect(req.queries)
    const baseDb = await dbNow()
    const scenarios: Record<string, FrameSnapshot & { missing: string[] }> = {}
    for (const sc of req.js.scenarios) {
      fresh()
      await host.load(html, { js: code, storage, watch })
      await host.idle()
      const missing: string[] = []
      for (const step of sc.steps) {
        if (step.do === 'reload') {
          const now = (await host.inspect([])).js?.storage ?? storage
          await host.load(html, { js: code, storage: now, watch })
        } else if (!(await host.act(step))) missing.push(step.selector)
        await host.idle()
      }
      const snap = await host.inspect(sc.queries)
      const db = await dbNow()
      scenarios[sc.key] = { ...snap, ...(db !== undefined ? { db } : {}), missing }
    }
    const js = base.js ?? { console: [], errors: [], state: {}, storage: {}, notices: [] }
    return { dom: base.dom, js: { ...js, ...(baseDb !== undefined ? { db: baseDb } : {}), scenarios } }
  } finally {
    ;(live as PageServer | null)?.stop()
    dispose()
  }
}
