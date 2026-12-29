/** Tipos compartidos por el iframe y el evaluador de criterios web. */
export interface DomQuery {
  selector: string
  attrs: string[]
  props: string[]
}
export interface ElementInfo {
  tag: string
  text: string
  attrs: Record<string, string | null>
  styles: Record<string, string>
}
/** Resultado por selector; null = selector inválido. */
export type DomSnapshot = Record<string, ElementInfo[] | null>

export interface TreeNode {
  /** Índice del elemento (para resaltarlo). */
  i: number
  tag: string
  id: string
  cls: string
  /** Líneas del código (null si el elemento no viene del editor). */
  start: number | null
  end: number | null
  text: string
  kids: TreeNode[]
}

/**
 * Lee el DOM y los estilos computados. AUTOCONTENIDA: se serializa con toString()
 * dentro del iframe, así que no puede usar nada de fuera de su cuerpo.
 */
export function collectSnapshot(doc: Document, win: { getComputedStyle(el: Element): CSSStyleDeclaration }, queries: DomQuery[]): DomSnapshot {
  const out: DomSnapshot = {}
  for (const q of queries) {
    let els: Element[]
    try {
      els = Array.from(doc.querySelectorAll(q.selector))
    } catch {
      out[q.selector] = null
      continue
    }
    out[q.selector] = els.slice(0, 50).map((el) => {
      const cs = q.props.length ? win.getComputedStyle(el) : null
      const attrs: Record<string, string | null> = {}
      for (const a of q.attrs) attrs[a] = el.getAttribute(a)
      const styles: Record<string, string> = {}
      for (const p of q.props) styles[p] = cs ? cs.getPropertyValue(p) : ''
      return { tag: el.tagName.toLowerCase(), text: (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 300), attrs, styles }
    })
  }
  return out
}
