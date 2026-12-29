import { collectSnapshot, type TreeNode } from './collect'
import { withRuntime, type RuntimeConfig } from './runtime'

/**
 * Programa que vive DENTRO del iframe sandbox (sin allow-same-origin: origen opaco).
 * AUTOCONTENIDO: se inyecta con toString(); solo usa sus parámetros y las APIs del iframe.
 * Habla con el padre únicamente por postMessage, firmando cada mensaje con `token`.
 * `live`: el documento del alumno ya viene completo (con JavaScript y su runtime); no se
 * repinta por mensajes, se informa su árbol al cargar y cada vez que el JS cambia el DOM.
 */
export function sandboxMain(token: string, collect: typeof collectSnapshot, live = false): void {
  document.currentScript?.remove()
  const post = (msg: Record<string, unknown>): void => parent.postMessage({ ...msg, token }, '*')
  const w = window as unknown as Record<string, unknown>
  if (live) w.__tcEmit = post
  let elements: Element[] = []
  let xray = false
  let current: Element | null = null

  const overlay = document.createElement('tc-xray')
  overlay.setAttribute('style', 'all:initial;position:fixed;pointer-events:none;z-index:2147483647;display:none;outline:2px solid rgb(14 165 233);background:rgb(14 165 233 / 0.12);border-radius:2px')
  const label = document.createElement('span')
  label.setAttribute('style', 'all:initial;position:absolute;left:-2px;top:-20px;padding:1px 6px;font:12px/18px monospace;color:white;background:rgb(3 105 161);border-radius:3px;white-space:nowrap')
  overlay.append(label)
  document.documentElement.append(overlay)

  function draw(el: Element | null): void {
    current = el
    if (!el || !el.isConnected) {
      overlay.style.display = 'none'
      return
    }
    const r = el.getBoundingClientRect()
    Object.assign(overlay.style, { display: 'block', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` })
    const cls = el.getAttribute('class')?.trim().split(/\s+/).join('.')
    label.textContent = `<${el.tagName.toLowerCase()}>${el.id ? `#${el.id}` : ''}${cls ? `.${cls}` : ''}`
    label.style.top = r.top < 22 ? `${r.height + 2}px` : '-20px'
  }

  const lines = (el: Element): [number, number] | null => {
    const m = /^(\d+)-(\d+)$/.exec(el.getAttribute('data-tc') ?? '')
    return m ? [Number(m[1]), Number(m[2])] : null
  }

  function buildTree(): TreeNode[] {
    elements = []
    const walk = (el: Element, depth: number): TreeNode | null => {
      if (el === overlay || el.hasAttribute('data-tc-internal') || elements.length > 400) return null
      const i = elements.push(el) - 1
      const span = lines(el)
      let text = ''
      for (const n of Array.from(el.childNodes)) if (n.nodeType === 3) text += n.textContent ?? ''
      const kids: TreeNode[] = []
      if (depth < 30) for (const c of Array.from(el.children)) {
        const k = walk(c, depth + 1)
        if (k) kids.push(k)
      }
      return { i, tag: el.tagName.toLowerCase(), id: el.id, cls: el.getAttribute('class') ?? '', start: span?.[0] ?? null, end: span?.[1] ?? null, text: text.replace(/\s+/g, ' ').trim().slice(0, 40), kids }
    }
    const root = walk(document.documentElement, 0)
    return root ? [root] : []
  }

  function render(html: string): void {
    const next = new DOMParser().parseFromString(html, 'text/html')
    const root = document.documentElement
    for (const a of Array.from(root.attributes)) root.removeAttribute(a.name)
    for (const a of Array.from(next.documentElement.attributes)) root.setAttribute(a.name, a.value)
    document.head.replaceWith(document.adoptNode(next.head))
    document.body.replaceWith(document.adoptNode(next.body))
    document.title = next.title
    post({ type: 'rendered', tree: buildTree() })
    draw(current && current.isConnected ? current : null)
  }

  function byLine(line: number): Element | null {
    let found: Element | null = null
    for (const el of elements) {
      const span = lines(el)
      if (span && span[0] <= line && line <= span[1]) found = el
    }
    return found
  }

  addEventListener('message', (e: MessageEvent) => {
    const d = e.data as { token?: unknown; type?: unknown; [k: string]: unknown } | null
    if (e.source !== parent || !d || d.token !== token) return
    if (d.type === 'render' && typeof d.html === 'string') render(d.html)
    else if (d.type === 'inspect' && typeof d.id === 'number' && Array.isArray(d.queries)) {
      if (typeof w.__tcSnap === 'function') (w.__tcSnap as () => void)()
      post({ type: 'snapshot', id: d.id, data: collect(document, window, d.queries), js: live ? (w.__tc ?? null) : null })
    } else if (d.type === 'act' && typeof d.id === 'number' && typeof d.step === 'object' && d.step !== null) {
      const act = w.__tcAct
      const ok = typeof act === 'function' ? (act as (s: unknown) => boolean)(d.step) : false
      // deja correr los manejadores y temporizadores cortos antes de responder
      setTimeout(() => post({ type: 'acted', id: d.id, ok }), 60)
    }
    else if (d.type === 'fetched' && typeof d.id === 'number') {
      const f = w.__tcFetched
      if (typeof f === 'function') (f as (id: number, reply: unknown) => void)(d.id, d.response ?? null)
    } else if (d.type === 'highlight') {
      if (typeof d.node === 'number') draw(elements[d.node] ?? null)
      else if (typeof d.line === 'number') draw(byLine(d.line))
      else draw(null)
    } else if (d.type === 'xray') {
      xray = d.on === true
      if (!xray) draw(null)
    }
  })

  const report = (el: Element | null): void => {
    const span = el ? lines(el) : null
    post({ type: 'hover', line: span ? span[0] : null, node: el ? elements.indexOf(el) : null })
  }
  document.addEventListener('mousemove', (e) => {
    if (!xray) return
    const el = e.target instanceof Element && e.target !== document.documentElement ? e.target : null
    if (el === current) return
    draw(el)
    report(el)
  })
  document.addEventListener('mouseleave', () => {
    if (!xray) return
    draw(null)
    report(null)
  })
  addEventListener('scroll', () => draw(current), true)
  addEventListener('resize', () => draw(current))

  if (live) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const tree = (): void => {
      clearTimeout(timer)
      timer = setTimeout(() => post({ type: 'rendered', tree: buildTree() }), 120)
    }
    addEventListener('DOMContentLoaded', () => {
      tree()
      new MutationObserver(tree).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true })
    })
    post({ type: 'ready' })
    return
  }

  // Enlaces y formularios no navegan: la vista previa explica qué habría pasado.
  // Sin allow-forms el navegador bloquea el envío ANTES del evento submit, así que se
  // intercepta el botón (o Enter en un campo), se valida y se informa lo que se enviaría.
  function sendForm(form: HTMLFormElement): void {
    if (!form.reportValidity()) return
    const pairs: string[] = []
    new FormData(form).forEach((v, k) => void pairs.push(`${k} = ${typeof v === 'string' ? v : v.name}`))
    post({ type: 'notice', kind: 'form', text: pairs.join(', ').slice(0, 200) })
  }
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element ? e.target : null
      const a = el?.closest('a[href]')
      const btn = el?.closest('button, input[type="submit"]') as HTMLButtonElement | HTMLInputElement | null
      if (a) {
        e.preventDefault()
        post({ type: 'notice', kind: 'link', text: (a.getAttribute('href') ?? '').slice(0, 200) })
      } else if (btn?.form && btn.type === 'submit') {
        e.preventDefault()
        sendForm(btn.form)
      }
    },
    true,
  )
  document.addEventListener(
    'keydown',
    (e) => {
      const t = e.target
      if (e.key === 'Enter' && t instanceof HTMLInputElement && t.form) {
        e.preventDefault()
        sendForm(t.form)
      }
    },
    true,
  )
  post({ type: 'ready' })
}

/** CSP del documento del alumno: sin red (fetch/XHR/WebSocket), solo recursos de presentación. */
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' *; img-src * data: blob:; font-src * data:; media-src * data: blob:"

export function buildSrcdoc(token: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>(${sandboxMain.toString()})(${JSON.stringify(token)}, ${collectSnapshot.toString()})</script></head><body></body></html>`
}

/**
 * Documento completo del alumno con JavaScript: CSP + bootstrap (modo live) al inicio
 * y el runtime (consola, errores, memoria, localStorage virtual) al final del <body>.
 */
export function buildLiveSrcdoc(token: string, doc: string, cfg: RuntimeConfig): string {
  const head = `<meta http-equiv="Content-Security-Policy" content="${CSP}"><script>(${sandboxMain.toString()})(${JSON.stringify(token)}, ${collectSnapshot.toString()}, true)</script>`
  const page = withRuntime(doc, cfg)
  const at = /<head[^>]*>/i.exec(page)
  if (at) return `${page.slice(0, at.index + at[0].length)}${head}${page.slice(at.index + at[0].length)}`
  const html = /<html[^>]*>/i.exec(page)
  if (html) return `${page.slice(0, html.index + html[0].length)}<head>${head}</head>${page.slice(html.index + html[0].length)}`
  return `<!doctype html><head>${head}</head>${page}`
}
