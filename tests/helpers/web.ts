import { collectSnapshot, withRuntime, type DomQuery, type DomSnapshot, type Inspection, type InspectRequest, type JsRun, type PageServer, type RuntimeConfig } from '@/core/engines/sandbox'
import { bootServer, serverDb } from './http'

/** Inspector de pruebas: un iframe nuevo de jsdom por revisión (en la app es el iframe sandbox). */
export async function jsdomInspector(html: string, req: InspectRequest): Promise<Inspection> {
  if (!req.js) return { dom: snapshotOf(html, req.queries) }
  const { code, storage, watch, server } = req.js
  const probes = server?.probes ?? []
  let live: PageServer | null = server ? server.start() : null
  const dbNow = async () => (live ? await live.db(probes) : undefined)
  const base = await jsPage(html, { js: code, storage, watch }, live)
  const baseDb = await dbNow()
  const out: Inspection = { dom: base.snapshot(req.queries), js: { ...base.run(), ...(baseDb !== undefined ? { db: baseDb } : {}), scenarios: {} } }
  base.close()
  for (const sc of req.js.scenarios) {
    live?.stop()
    live = server ? server.start() : null
    let page = await jsPage(html, { js: code, storage, watch }, live)
    const missing: string[] = []
    for (const step of sc.steps) {
      if (step.do === 'reload') {
        const now = page.run().storage
        page.close()
        page = await jsPage(html, { js: code, storage: now, watch }, live)
      } else if (!(await page.act(step))) missing.push(step.selector)
    }
    const db = await dbNow()
    out.js!.scenarios[sc.key] = { dom: page.snapshot(sc.queries), js: page.run(), ...(db !== undefined ? { db } : {}), missing }
    page.close()
  }
  live?.stop()
  return out
}

/** Servidor en proceso para las páginas de la Etapa 7 (en la app es un Worker). */
export async function nodePageServer(code: string, setup?: string): Promise<() => PageServer> {
  const db = setup === undefined ? null : await serverDb(setup)
  return () => {
    const api = bootServer(code, db)
    return { request: (r) => Promise.resolve(api.handle(r)), db: (p = []) => Promise.resolve(api.db(p)), stop: () => undefined }
  }
}

export function snapshotOf(html: string, queries: DomQuery[]): DomSnapshot {
  const frame = document.createElement('iframe')
  document.body.append(frame)
  try {
    const doc = frame.contentDocument!
    doc.open()
    doc.write(html)
    doc.close()
    return collectSnapshot(doc, frame.contentWindow!, queries)
  } finally {
    frame.remove()
  }
}

const tick = (ms = 0): Promise<void> => new Promise((r) => setTimeout(r, ms))

/**
 * jsdom no avisa `unhandledrejection` a la página como el navegador: se reenvía desde Node a la página
 * viva (el runtime lo anota como error) y se marca como atendido para que Vitest no lo cuente.
 */
const pages = new Set<Window>()
export const FORWARDED = Symbol.for('tc-forwarded-rejection')
process.prependListener('unhandledRejection', (reason) => {
  const win = [...pages].at(-1)
  if (!win || typeof reason !== 'object' || reason === null) return
  ;(reason as Record<symbol, boolean>)[FORWARDED] = true
  const ev = new (win as Window & typeof globalThis).Event('unhandledrejection') as Event & { reason?: unknown }
  ev.reason = reason
  win.dispatchEvent(ev)
})
type Win = Window & { __tc?: JsRun; __tcSnap?: () => void; __tcAct?: (s: unknown) => boolean; __tcEmit?: (m: never) => void; __tcFetched?: (id: unknown, r: unknown) => void }

/** Página con JavaScript y el mismo runtime que usa el iframe sandbox. `server`: responde sus fetch. */
export async function jsPage(html: string, cfg: RuntimeConfig, server: PageServer | null = null) {
  const frame = document.createElement('iframe')
  document.body.append(frame)
  const doc = frame.contentDocument!
  doc.open()
  doc.write(withRuntime(html, cfg))
  doc.close()
  const win = frame.contentWindow as unknown as Win
  pages.add(frame.contentWindow!)
  // Igual que el puente del iframe: el runtime envía cada fetch en el siguiente turno.
  let pending = 0
  win.__tcEmit = (m: { type?: string; id?: number; request?: Parameters<PageServer['request']>[0] }) => {
    if (m.type !== 'fetch' || !m.request) return
    pending++
    const reply = server ? server.request(m.request).then((x) => x.response) : Promise.resolve(null)
    void reply.then((r) => {
      pending--
      win.__tcFetched?.(m.id, JSON.parse(JSON.stringify(r)))
    })
  }
  /** Espera a que la página termine de hablar con el servidor (y de pintar lo que recibió). */
  const settle = async (): Promise<void> => {
    let quiet = 0
    for (let i = 0; i < 400 && quiet < 3; i++) {
      await tick(2)
      quiet = pending === 0 ? quiet + 1 : 0
    }
  }
  await tick(5)
  await settle()
  return {
    win,
    doc,
    run(): JsRun {
      win.__tcSnap?.()
      return JSON.parse(JSON.stringify(win.__tc ?? { console: [], errors: [], state: {}, storage: {}, notices: [] })) as JsRun
    },
    snapshot: (queries: DomQuery[]): DomSnapshot => collectSnapshot(doc, frame.contentWindow!, queries),
    async act(step: unknown): Promise<boolean> {
      const ok = win.__tcAct?.(step) ?? false
      await tick(5)
      await settle()
      return ok
    },
    close: (): void => {
      pages.delete(frame.contentWindow!)
      frame.remove()
    },
  }
}
