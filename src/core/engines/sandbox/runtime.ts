import { protectLoops } from './js-tools'

/** Acción de un escenario de revisión (simula a una persona usando la página). */
export type ScenarioStep = { do: 'click'; selector: string } | { do: 'type'; selector: string; text: string } | { do: 'reload' }

/** Marca de los textos que representan un elemento de la página (ver jsRuntime). */
export const ELEMENT_MARK = '\u2063'
/** Valor de la memoria del alumno, ya convertido a algo que viaja por postMessage. */
export type JsValue = null | boolean | number | string | JsValue[] | { [key: string]: JsValue }
export interface ConsoleLine {
  level: 'log' | 'info' | 'warn' | 'error'
  text: string
  line: number | null
}
export interface JsErrorInfo {
  name: string
  message: string
  line: number | null
}
/** Todo lo que observa el runtime: consola, errores, memoria vigilada y localStorage virtual. */
export interface JsRun {
  console: ConsoleLine[]
  errors: JsErrorInfo[]
  state: Record<string, JsValue>
  storage: Record<string, string>
  notices: string[]
}
export interface RuntimeConfig {
  /** app.js del alumno (ya protegido contra bucles infinitos). */
  js: string
  /** localStorage inicial (aislado por proyecto o lección). */
  storage: Record<string, string>
  /** Variables de primer nivel que se muestran en el Visualizador de memoria. */
  watch: string[]
}

/**
 * Runtime que vive DENTRO del documento del alumno (iframe sandbox en la app, jsdom en tests).
 * AUTOCONTENIDO: se inyecta con toString(). Nunca toca la app: guarda lo observado en
 * window.__tc y, si existe, avisa por window.__tcEmit (que el bootstrap firma y envía al padre).
 */
export function jsRuntime(cfg: RuntimeConfig): void {
  type Msg = Record<string, unknown>
  type Value = null | boolean | number | string | Value[] | { [key: string]: Value }
  const w = window as unknown as Record<string, unknown>
  const loader = document.currentScript
  const tc = { console: [] as Msg[], errors: [] as Msg[], state: {} as Record<string, Value>, storage: { ...cfg.storage }, notices: [] as string[] }
  w.__tc = tc
  const emit = (m: Msg): void => {
    const f = w.__tcEmit
    if (typeof f === 'function') (f as (m: Msg) => void)(m)
  }
  const nativeAdd = EventTarget.prototype.addEventListener
  const nativeRemove = EventTarget.prototype.removeEventListener

  // ── Valores de memoria → datos simples (sin funciones ni nodos del DOM) ──
  function plain(v: unknown, depth: number, seen: Set<unknown>): Value {
    if (v === null || typeof v === 'boolean' || typeof v === 'string') return v as Value
    if (typeof v === 'number') return Number.isFinite(v) ? v : String(v)
    if (typeof v === 'undefined') return '(sin valor)'
    if (typeof v === 'function') return `ƒ ${(v as { name?: string }).name || 'función'}()`
    if (typeof v !== 'object') return String(v)
    if (seen.has(v)) return '(se repite)'
    // Elementos del DOM: texto marcado con U+2063 (invisible) para mostrarlos como "elemento", no como texto.
    if (typeof Element !== 'undefined' && v instanceof Element) return `\u2063<${v.tagName.toLowerCase()}${v.id ? `#${v.id}` : ''}>`
    if (v instanceof Date) return v.toISOString()
    if (depth > 5) return '…'
    seen.add(v)
    try {
      if (Array.isArray(v)) return v.slice(0, 100).map((x) => plain(x, depth + 1, seen))
      if (v instanceof Map) return [...v.entries()].slice(0, 100).map(([k, x]) => [plain(k, depth + 1, seen), plain(x, depth + 1, seen)])
      if (v instanceof Set) return [...v].slice(0, 100).map((x) => plain(x, depth + 1, seen))
      const out: Record<string, Value> = {}
      for (const k of Object.keys(v).slice(0, 50)) out[k] = plain((v as Record<string, unknown>)[k], depth + 1, seen)
      return out
    } finally {
      seen.delete(v)
    }
  }
  const show = (v: unknown): string => {
    if (typeof v === 'string') return v
    const p = plain(v, 0, new Set())
    return typeof p === 'string' ? p : JSON.stringify(p)
  }
  const lineFromStack = (stack: string | undefined): number | null => {
    const m = /app\.js:(\d+)/.exec(stack ?? '')
    return m ? Number(m[1]) : null
  }

  // ── localStorage virtual: el origen del iframe es opaco y el real no está disponible ──
  const store = tc.storage
  const changed = (): void => emit({ type: 'storage', data: { ...store } })
  const fake = {
    getItem: (k: unknown): string | null => (Object.prototype.hasOwnProperty.call(store, String(k)) ? store[String(k)]! : null),
    setItem: (k: unknown, v: unknown): void => {
      store[String(k)] = String(v)
      changed()
    },
    removeItem: (k: unknown): void => {
      delete store[String(k)]
      changed()
    },
    clear: (): void => {
      for (const k of Object.keys(store)) delete store[k]
      changed()
    },
    key: (i: number): string | null => Object.keys(store)[i] ?? null,
    get length(): number {
      return Object.keys(store).length
    },
  }
  try {
    Object.defineProperty(window, 'localStorage', { value: fake, configurable: true })
  } catch {
    /* sin localStorage virtual: el alumno verá el error traducido */
  }

  // ── Consola ──
  const levels = ['log', 'info', 'warn', 'error'] as const
  const con = console as unknown as Record<string, (...a: unknown[]) => void>
  for (const level of levels) {
    const original = con[level]
    con[level] = (...args: unknown[]): void => {
      if (tc.console.length < 200) {
        const entry = { level, text: args.map(show).join(' ').slice(0, 500), line: lineFromStack(new Error().stack) }
        tc.console.push(entry)
        emit({ type: 'console', line: entry })
      }
      original?.apply(console, args)
    }
  }

  // Sin allow-modals, alert/prompt/confirm no abren ventanas: se avisa en la consola.
  w.alert = (m?: unknown): void => con.info!(`Aviso: ${show(m ?? '')}`)
  w.confirm = (m?: unknown): boolean => {
    con.info!(`Pregunta: ${show(m ?? '')} (en la vista previa se responde «sí»)`)
    return true
  }
  w.prompt = (m?: unknown): null => {
    con.warn!(`prompt no funciona en la vista previa: usa un <input>. (${show(m ?? '')})`)
    return null
  }

  // ── fetch simulado: la página solo habla con el servidor del taller (no hay red) ──
  type Reply = { status: number; kind: 'json' | 'text' | 'empty'; body: unknown } | null
  let fetchSeq = 0
  const waiting = new Map<number, (r: Reply) => void>()
  w.__tcFetched = (id: unknown, reply: unknown): void => {
    const f = waiting.get(Number(id))
    if (!f) return
    waiting.delete(Number(id))
    f((reply ?? null) as Reply)
  }
  const respond = (r: NonNullable<Reply>, url: string): unknown => {
    const text = r.kind === 'json' ? JSON.stringify(r.body) : r.kind === 'text' ? String(r.body ?? '') : ''
    let used = false
    const read = (): void => {
      if (used) throw new TypeError("Failed to execute 'json' on 'Response': body stream already read")
      used = true
    }
    const type = r.kind === 'json' ? 'application/json; charset=utf-8' : r.kind === 'text' ? 'text/html; charset=utf-8' : null
    return {
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      statusText: '',
      url,
      headers: { get: (k: unknown): string | null => (String(k).toLowerCase() === 'content-type' ? type : null) },
      json: (): Promise<unknown> => {
        try {
          read()
          return Promise.resolve(JSON.parse(text))
        } catch (e) {
          if (e instanceof TypeError) return Promise.reject(e)
          return Promise.reject(new SyntaxError(text ? `Unexpected token '${text[0]}', "${text.slice(0, 30)}" is not valid JSON` : 'Unexpected end of JSON input'))
        }
      },
      text: (): Promise<string> => {
        try {
          read()
        } catch (e) {
          return Promise.reject(e)
        }
        return Promise.resolve(text)
      },
    }
  }
  const jsonHeader = (h: unknown): boolean => {
    if (!h || typeof h !== 'object') return false
    const get = (h as { get?: unknown }).get
    if (typeof get === 'function') return /json/i.test(String((get as (k: string) => unknown).call(h, 'content-type') ?? ''))
    return Object.entries(h as Record<string, unknown>).some(([k, v]) => k.toLowerCase() === 'content-type' && /json/i.test(String(v)))
  }
  const fakeFetch = (input: unknown, init?: { method?: unknown; body?: unknown; headers?: unknown }): Promise<unknown> =>
    new Promise((resolve, reject) => {
      const offline = (): void => reject(new TypeError('Failed to fetch'))
      const raw = (typeof input === 'string' ? input : typeof (input as { url?: unknown } | null)?.url === 'string' ? (input as { url: string }).url : String(input)).trim()
      // Rutas de tu servidor: "/api/items" o "http://localhost:3000/api/items". Otra dirección: sin red.
      const m = /^(?:https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)?(\/[^#]*)$/i.exec(raw) ?? (/^[\w-]+(?:[/?][^#]*)?$/.test(raw) ? ['', `/${raw}`] : null)
      const method = String(init?.method ?? 'GET').toUpperCase()
      if (!m || !['GET', 'POST', 'PUT', 'DELETE'].includes(method)) return offline()
      // Como el navegador: los espacios de la dirección viajan como %20.
      const path = m[1]!.replace(/ /g, '%20')
      const request: Record<string, unknown> = { method, path }
      // Como Express: sin el encabezado Content-Type: application/json, express.json() no lee el cuerpo.
      if (init?.body !== undefined && init.body !== null && jsonHeader(init.headers))
        try {
          request.body = JSON.parse(String(init.body)) as unknown
        } catch {
          /* cuerpo que no es JSON: el servidor no lo entiende */
        }
      const id = ++fetchSeq
      waiting.set(id, (reply) => (reply ? resolve(respond(reply, path)) : offline()))
      // Se envía en el siguiente turno: la página termina de cargar sin esperar al servidor.
      setTimeout(() => emit({ type: 'fetch', id, request }), 0)
      setTimeout(() => {
        if (waiting.delete(id)) offline()
      }, 8000)
    })
  try {
    Object.defineProperty(window, 'fetch', { value: fakeFetch, configurable: true, writable: true })
  } catch {
    /* sin fetch simulado */
  }

  // ── Errores sin atrapar ──
  const report = (name: string, message: string, line: number | null): void => {
    if (tc.errors.length >= 20) return
    const entry = { name, message: message.slice(0, 300), line }
    tc.errors.push(entry)
    emit({ type: 'jserror', error: entry })
  }
  nativeAdd.call(window, 'error', ((e: ErrorEvent) => {
    const err = e.error as { name?: string; message?: string; stack?: string } | null
    const name = err?.name ?? /(\w*Error)/.exec(e.message ?? '')?.[1] ?? 'Error'
    const line = /app\.js$/.test(e.filename ?? '') ? e.lineno : lineFromStack(err?.stack)
    report(name, err?.message ?? e.message ?? 'Error', line || null)
  }) as EventListener)
  nativeAdd.call(window, 'unhandledrejection', ((e: PromiseRejectionEvent) => {
    const r = e.reason as { name?: string; message?: string; stack?: string } | null
    report(r?.name ?? 'Error', r?.message ?? String(e.reason), lineFromStack(r?.stack))
  }) as EventListener)

  // ── Memoria vigilada: se vuelve a leer tras cada evento y cada cierto tiempo ──
  let last = ''
  function snap(): void {
    const read = w.__tcWatch
    if (typeof read !== 'function') return
    let raw: Record<string, unknown> = {}
    try {
      raw = (read as () => Record<string, unknown>)()
    } catch {
      return
    }
    const data: Record<string, Value> = {}
    for (const k of Object.keys(raw)) if (typeof raw[k] !== 'function') data[k] = plain(raw[k], 0, new Set())
    const json = JSON.stringify(data)
    if (json === last) return
    last = json
    tc.state = data
    emit({ type: 'state', data })
  }
  w.__tcSnap = snap
  let pending = false
  const later = (): void => {
    if (pending) return
    pending = true
    setTimeout(() => {
      pending = false
      snap()
    }, 0)
  }
  const wrapped = new WeakMap<object, EventListener>()
  EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, fn: EventListenerOrEventListenerObject | null, opts?: boolean | AddEventListenerOptions): void {
    if (typeof fn !== 'function') return nativeAdd.call(this, type, fn, opts)
    let wfn = wrapped.get(fn)
    if (!wfn) {
      wfn = function (this: unknown, ev: Event): unknown {
        try {
          return (fn as (this: unknown, ev: Event) => unknown).call(this, ev)
        } finally {
          later()
        }
      }
      wrapped.set(fn, wfn)
    }
    nativeAdd.call(this, type, wfn, opts)
  }
  EventTarget.prototype.removeEventListener = function (this: EventTarget, type: string, fn: EventListenerOrEventListenerObject | null, opts?: boolean | EventListenerOptions): void {
    nativeRemove.call(this, type, (fn && wrapped.get(fn)) || fn, opts)
  }

  // ── Enlaces y formularios: no navegan; el envío se convierte en evento submit para el JS ──
  const notice = (kind: 'form' | 'link', text: string): void => {
    tc.notices.push(`${kind}:${text}`)
    emit({ type: 'notice', kind, text: text.slice(0, 200) })
  }
  function submit(form: HTMLFormElement): void {
    if (typeof form.reportValidity === 'function' && !form.reportValidity()) return
    const ev = new Event('submit', { bubbles: true, cancelable: true })
    if (!form.dispatchEvent(ev)) return
    const pairs: string[] = []
    new FormData(form).forEach((v, k) => void pairs.push(`${k} = ${typeof v === 'string' ? v : v.name}`))
    notice('form', pairs.join(', '))
  }
  nativeAdd.call(
    document,
    'click',
    ((e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target : null
      const a = el?.closest('a[href]')
      const btn = el?.closest('button, input[type="submit"]') as HTMLButtonElement | HTMLInputElement | null
      if (a) {
        e.preventDefault()
        notice('link', a.getAttribute('href') ?? '')
      } else if (btn?.form && btn.type === 'submit') {
        e.preventDefault()
        submit(btn.form)
      }
    }) as EventListener,
    true,
  )
  nativeAdd.call(
    document,
    'keydown',
    ((e: KeyboardEvent) => {
      const t = e.target
      if (e.key === 'Enter' && t instanceof HTMLInputElement && t.form) {
        e.preventDefault()
        submit(t.form)
      }
    }) as EventListener,
    true,
  )

  // ── Acciones de los escenarios de revisión ──
  w.__tcAct = (step: { do: string; selector?: string; text?: string }): boolean => {
    let el: Element | null = null
    try {
      el = step.selector ? document.querySelector(step.selector) : null
    } catch {
      return false
    }
    if (!el) return false
    if (step.do === 'click') (el as HTMLElement).click()
    else if (step.do === 'type' && 'value' in el) {
      ;(el as HTMLInputElement).value = step.text ?? ''
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }
    later()
    return true
  }

  // ── Ejecuta app.js al final del <body> (antes de DOMContentLoaded, como un <script> normal) ──
  const parentEl = loader?.parentNode ?? document.body ?? document.documentElement
  const script = document.createElement('script')
  script.text = `${cfg.js}\n//# sourceURL=app.js`
  parentEl.insertBefore(script, loader?.nextSibling ?? null)
  const names = cfg.watch.filter((n) => /^[A-Za-z_$][\w$]*$/.test(n))
  const watcher = document.createElement('script')
  watcher.text = `window.__tcWatch=function(){var o={};${names.map((n) => `try{o[${JSON.stringify(n)}]=${n}}catch(e){}`).join('')}return o}`
  parentEl.insertBefore(watcher, script.nextSibling)
  loader?.remove()
  script.remove()
  watcher.remove()
  snap()
  nativeAdd.call(window, 'load', () =>
    setTimeout(() => {
      snap()
      emit({ type: 'loaded' })
    }, 30),
  )
  setInterval(snap, 800)
}

/** JSON seguro dentro de un <script>: ningún "</script" ni "<!--" puede cerrar la etiqueta. */
const scriptJson = (v: unknown): string => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

/** Añade el runtime al final del <body> del documento del alumno (sirve en el iframe y en jsdom). */
export function withRuntime(doc: string, cfg: RuntimeConfig): string {
  const loader = `<script data-tc-internal>(${jsRuntime.toString()})(${scriptJson({ ...cfg, js: protectLoops(cfg.js) })})</script>`
  const i = doc.search(/<\/body\s*>(?![\s\S]*<\/body\s*>)/i)
  return i >= 0 ? `${doc.slice(0, i)}${loader}${doc.slice(i)}` : `${doc}${loader}`
}
