import type { EngineError } from '../types'
import { closest } from '../pseint/errors'

/**
 * Analizador ligero de HTML para el traductor humano y el Modo Rayos X.
 * No reemplaza al parser del navegador: detecta los errores típicos de quien empieza
 * (etiqueta sin cerrar, mala anidación, cierre sobrante, nombre mal escrito) y marca
 * cada etiqueta con data-tc="inicio-fin" (líneas) para enlazar editor ↔ vista previa.
 */
export const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title'])
const KNOWN_TAGS = new Set([
  ...VOID_TAGS,
  ...'html head body title style script noscript template header footer main nav section article aside address h1 h2 h3 h4 h5 h6 hgroup p div span a strong em b i u s small mark sub sup code pre kbd samp var q cite abbr time data dfn bdi bdo ruby rt rp del ins blockquote figure figcaption ul ol li dl dt dd menu table caption thead tbody tfoot tr th td colgroup form label button select option optgroup textarea fieldset legend datalist output progress meter details summary dialog picture audio video canvas iframe object map slot search svg path circle rect line polygon polyline ellipse g text defs use'.split(' '),
])
/** Nombres en español que los niños suelen probar. */
const SPANISH_TAGS: Record<string, string> = {
  imagen: 'img', parrafo: 'p', 'párrafo': 'p', titulo: 'h1', 'título': 'h1', lista: 'ul', elemento: 'li', enlace: 'a', vinculo: 'a',
  boton: 'button', 'botón': 'button', negrita: 'strong', cursiva: 'em', cabecera: 'header', encabezado: 'header', pie: 'footer',
  seccion: 'section', 'sección': 'section', articulo: 'article', 'artículo': 'article', formulario: 'form', etiqueta: 'label',
  entrada: 'input', caja: 'div', principal: 'main', navegacion: 'nav', 'navegación': 'nav', cuerpo: 'body', cabeza: 'head',
}

export interface HtmlAnalysis {
  error: EngineError | null
  /** Mismo HTML con data-tc="inicio-fin" en cada etiqueta. */
  instrumented: string
}

interface Open {
  tag: string
  line: number
  /** Posición donde se inserta el atributo de líneas. */
  at: number
}

function lineIndex(src: string): (offset: number) => number {
  const starts = [0]
  for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1)
  return (offset) => {
    let lo = 0
    let hi = starts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (starts[mid]! <= offset) lo = mid
      else hi = mid - 1
    }
    return lo + 1
  }
}

/** Busca el > que cierra la etiqueta, respetando comillas. -1 si no hay. */
function tagEnd(src: string, from: number): number {
  let quote: string | null = null
  for (let i = from; i < src.length; i++) {
    const c = src[i]!
    if (quote) {
      if (c === quote) quote = null
    } else if (c === '"' || c === "'") quote = c
    else if (c === '>') return i
    else if (c === '<') return -1
  }
  return -1
}

export function analyzeHtml(src: string): HtmlAnalysis {
  const lineAt = lineIndex(src)
  const err = (code: string, offset: number, data: Record<string, string> = {}): EngineError => ({
    code,
    line: lineAt(offset),
    raw: `${code} ${JSON.stringify(data)}`,
    data,
  })
  let error: EngineError | null = null
  const report = (e: EngineError): void => void (error ??= e)

  const gap = src.indexOf('___')
  if (gap >= 0) report(err('hueco', gap))

  const stack: Open[] = []
  const marks: { at: number; start: number; end: number }[] = []
  const close = (o: Open, endLine: number): void => void marks.push({ at: o.at, start: o.line, end: endLine })

  let i = 0
  while (i < src.length) {
    const lt = src.indexOf('<', i)
    if (lt < 0) break
    if (src.startsWith('<!--', lt)) {
      const end = src.indexOf('-->', lt + 4)
      i = end < 0 ? src.length : end + 3
      continue
    }
    if (src[lt + 1] === '!' || src[lt + 1] === '?') {
      const end = src.indexOf('>', lt)
      i = end < 0 ? src.length : end + 1
      continue
    }
    const closing = src[lt + 1] === '/'
    const nameMatch = /^[A-Za-z][A-Za-z0-9-]*/.exec(src.slice(lt + (closing ? 2 : 1), lt + 40))
    if (!nameMatch) {
      i = lt + 1 // un < suelto en el texto (p. ej. 3 < 5)
      continue
    }
    const tag = nameMatch[0].toLowerCase()
    const nameEnd = lt + (closing ? 2 : 1) + nameMatch[0].length
    const gt = tagEnd(src, nameEnd)
    if (gt < 0) {
      report(err('html-sin-mayor', lt, { tag }))
      i = nameEnd
      continue
    }
    if (!KNOWN_TAGS.has(tag) && !tag.includes('-')) {
      const suggestion = SPANISH_TAGS[tag] ?? closest(tag, KNOWN_TAGS)
      if (suggestion) report(err('html-etiqueta-desconocida', lt, { tag, suggestion }))
    }
    if (closing) {
      if (VOID_TAGS.has(tag)) report(err('html-cierre-vacio', lt, { tag }))
      else {
        const idx = stack.map((o) => o.tag).lastIndexOf(tag)
        if (idx < 0) report(err('html-cierre-sobrante', lt, { tag }))
        else {
          if (idx < stack.length - 1) report(err('html-mal-anidada', lt, { tag, open: stack.at(-1)!.tag }))
          const line = lineAt(lt)
          while (stack.length > idx) close(stack.pop()!, line)
        }
      }
      i = gt + 1
      continue
    }
    const open: Open = { tag, line: lineAt(lt), at: nameEnd }
    i = gt + 1
    if (VOID_TAGS.has(tag)) {
      close(open, open.line)
      continue
    }
    if (RAW_TEXT.has(tag)) {
      // El contenido de <style>, <script>… es texto: se salta hasta su cierre.
      const endTag = src.toLowerCase().indexOf(`</${tag}`, i)
      if (endTag < 0) {
        report(err('html-sin-cerrar', lt, { tag }))
        close(open, lineAt(src.length))
        i = src.length
      } else {
        close(open, lineAt(endTag))
        const gt2 = src.indexOf('>', endTag)
        i = gt2 < 0 ? src.length : gt2 + 1
      }
      continue
    }
    stack.push(open)
  }
  if (stack.length) {
    const last = stack.at(-1)!
    report({ code: 'html-sin-cerrar', line: last.line, raw: `html-sin-cerrar ${last.tag}`, data: { tag: last.tag } })
    const endLine = lineAt(src.length)
    while (stack.length) close(stack.pop()!, endLine)
  }

  marks.sort((a, b) => b.at - a.at)
  let instrumented = src
  for (const m of marks) instrumented = `${instrumented.slice(0, m.at)} data-tc="${m.start}-${m.end}"${instrumented.slice(m.at)}`
  return { error, instrumented }
}
