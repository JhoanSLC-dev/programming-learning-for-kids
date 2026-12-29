import type { EngineError } from '../types'
import { closest } from '../pseint/errors'

/**
 * Analizador de CSS para el traductor humano, los criterios `css-rule` y el
 * Laboratorio de Caja (lectura/escritura de declaraciones con posiciones exactas).
 */
export interface CssDecl {
  prop: string
  value: string
  line: number
  /** [start, valueEnd) cubre "prop: valor" sin el punto y coma. */
  start: number
  valueEnd: number
  semicolon: boolean
}
export interface CssRule {
  selector: string
  /** Condición del @media que la contiene, o null. */
  media: string | null
  line: number
  /** Índice justo después de { y del } que cierra. */
  bodyStart: number
  bodyEnd: number
  decls: CssDecl[]
}
export interface CssAnalysis {
  rules: CssRule[]
  error: EngineError | null
}

export const KNOWN_PROPS = new Set(
  'accent-color align-content align-items align-self all animation animation-delay animation-direction animation-duration animation-fill-mode animation-iteration-count animation-name animation-play-state animation-timing-function appearance aspect-ratio backdrop-filter backface-visibility background background-attachment background-blend-mode background-clip background-color background-image background-origin background-position background-repeat background-size block-size border border-block border-bottom border-bottom-color border-bottom-left-radius border-bottom-right-radius border-bottom-style border-bottom-width border-collapse border-color border-image border-inline border-left border-left-color border-left-style border-left-width border-radius border-right border-right-color border-right-style border-right-width border-spacing border-style border-top border-top-color border-top-left-radius border-top-right-radius border-top-style border-top-width border-width bottom box-shadow box-sizing caption-side caret-color clear clip-path color column-count column-gap columns container container-type content cursor direction display empty-cells filter flex flex-basis flex-direction flex-flow flex-grow flex-shrink flex-wrap float font font-family font-size font-stretch font-style font-variant font-weight gap grid grid-area grid-auto-columns grid-auto-flow grid-auto-rows grid-column grid-column-end grid-column-start grid-row grid-row-end grid-row-start grid-template grid-template-areas grid-template-columns grid-template-rows height hyphens inline-size inset inset-block inset-inline isolation justify-content justify-items justify-self left letter-spacing line-height list-style list-style-image list-style-position list-style-type margin margin-block margin-bottom margin-inline margin-left margin-right margin-top max-height max-width min-height min-width mix-blend-mode object-fit object-position opacity order outline outline-color outline-offset outline-style outline-width overflow overflow-wrap overflow-x overflow-y padding padding-block padding-bottom padding-inline padding-left padding-right padding-top place-content place-items place-self pointer-events position quotes resize right rotate row-gap scale scroll-behavior table-layout text-align text-decoration text-decoration-color text-decoration-line text-decoration-style text-indent text-overflow text-shadow text-transform text-wrap top transform transform-origin transition transition-delay transition-duration transition-property transition-timing-function translate user-select vertical-align visibility white-space width word-break word-spacing word-wrap writing-mode z-index zoom'.split(' '),
)
const SPANISH_PROPS: Record<string, string> = {
  fondo: 'background', 'color-fondo': 'background-color', 'color-de-fondo': 'background-color', margen: 'margin', relleno: 'padding',
  borde: 'border', ancho: 'width', alto: 'height', altura: 'height', 'tamaño': 'font-size', tamano: 'font-size', 'tamaño-letra': 'font-size',
  'tamaño-de-letra': 'font-size', 'tamano-letra': 'font-size', fuente: 'font-family', letra: 'font-family', alinear: 'text-align',
  alineacion: 'text-align', 'alineación': 'text-align', espacio: 'gap', esquinas: 'border-radius', redondeo: 'border-radius',
  sombra: 'box-shadow', mostrar: 'display', opacidad: 'opacity', grosor: 'font-weight', peso: 'font-weight',
}
const SPANISH_VALUES: Record<string, string> = {
  rojo: 'red', azul: 'blue', verde: 'green', amarillo: 'yellow', negro: 'black', blanco: 'white', rosa: 'pink', rosado: 'pink',
  morado: 'purple', violeta: 'violet', naranja: 'orange', anaranjado: 'orange', gris: 'gray', marron: 'brown', 'marrón': 'brown',
  cafe: 'brown', 'café': 'brown', celeste: 'lightblue', dorado: 'gold', plateado: 'silver', centro: 'center', centrado: 'center',
  izquierda: 'left', derecha: 'right', arriba: 'top', abajo: 'bottom', fila: 'row', columna: 'column', negrita: 'bold',
  cursiva: 'italic', solido: 'solid', 'sólido': 'solid', punteado: 'dotted', discontinuo: 'dashed', ninguno: 'none', nada: 'none',
  bloque: 'block', oculto: 'hidden', automatico: 'auto', 'automático': 'auto', envolver: 'wrap',
}
/** Propiedades cuyo valor es texto libre (no se buscan palabras en español). */
const FREE_TEXT = new Set(['font-family', 'font', 'content', 'grid-template-areas', 'grid-area', 'animation-name', 'quotes'])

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

export function analyzeCss(src: string): CssAnalysis {
  // Comentarios → espacios (mismas posiciones y saltos de línea).
  const masked = src.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, (m) => m.replace(/[^\n]/g, ' '))
  const lineAt = lineIndex(src)
  const rules: CssRule[] = []
  let error: EngineError | null = null
  const report = (code: string, offset: number, data: Record<string, string> = {}): void =>
    void (error ??= { code, line: lineAt(offset), raw: `${code} ${JSON.stringify(data)}`, data })

  const gap = src.indexOf('___')
  if (gap >= 0) report('hueco', gap)

  /** Siguiente carácter de `chars` fuera de comillas. */
  const next = (from: number, chars: string): number => {
    let quote: string | null = null
    for (let i = from; i < masked.length; i++) {
      const c = masked[i]!
      if (quote) {
        if (c === quote) quote = null
      } else if (c === '"' || c === "'") quote = c
      else if (chars.includes(c)) return i
    }
    return -1
  }
  const skipSpace = (i: number): number => {
    while (i < masked.length && /\s/.test(masked[i]!)) i++
    return i
  }

  function parseDecl(s: number, e: number, decls: CssDecl[]): void {
    const start = skipSpace(s)
    if (start >= e) return
    let end = e
    while (end > start && /\s/.test(masked[end - 1]!)) end--
    const text = masked.slice(start, end)
    const colon = text.indexOf(':')
    if (colon < 0) {
      report('css-falta-dos-puntos', start, { text: text.slice(0, 30) })
      return
    }
    // "color: red⏎ background: blue" → faltó el ; al final de la primera línea.
    const missing = /\n\s*-?[a-zA-Z][\w-]*\s*:/.exec(text.slice(colon + 1))
    if (missing) {
      const cut = start + colon + 1 + missing.index
      report('css-falta-punto-coma', start, { prop: text.slice(0, colon).trim() })
      parseDecl(start, cut, decls)
      parseDecl(cut, e, decls)
      return
    }
    const prop = text.slice(0, colon).trim().toLowerCase()
    const value = text.slice(colon + 1).trim()
    decls.push({ prop, value, line: lineAt(start), start, valueEnd: end, semicolon: masked[e] === ';' })
    if (!prop.startsWith('-') && !KNOWN_PROPS.has(prop)) {
      const suggestion = SPANISH_PROPS[prop] ?? closest(prop, KNOWN_PROPS)
      if (suggestion) report('css-propiedad-desconocida', start, { word: prop, suggestion })
    }
    if (!value) report('css-valor-vacio', start, { prop })
    else if (!FREE_TEXT.has(prop)) {
      const words = value.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, ' ').match(/[a-záéíóúñ]+/gi) ?? []
      for (const w of words) {
        const en = SPANISH_VALUES[w.toLowerCase()]
        if (en) report('css-valor-en-espanol', start, { word: w, suggestion: en, prop })
      }
    }
  }

  /** Lista de reglas hasta EOF (o hasta el } que cierra un @media). */
  function parseList(pos: number, media: string | null): number {
    for (;;) {
      pos = skipSpace(pos)
      if (pos >= masked.length) {
        if (media !== null) report('css-falta-llave', masked.length - 1, { selector: `@media ${media}` })
        return pos
      }
      const c = masked[pos]!
      if (c === '}') {
        if (media !== null) return pos + 1
        report('css-llave-sobrante', pos)
        pos++
        continue
      }
      if (c === '@') {
        const j = next(pos, '{;')
        if (j < 0) return masked.length
        if (masked[j] === ';') {
          pos = j + 1
          continue
        }
        const prelude = masked.slice(pos, j).trim()
        const m = /^@media\s*(.*)$/i.exec(prelude)
        if (m) pos = parseList(j + 1, m[1]!.trim())
        else {
          // Otro bloque @ (keyframes, font-face…): se salta entero.
          let depth = 1
          pos = j + 1
          while (pos < masked.length && depth > 0) {
            if (masked[pos] === '{') depth++
            else if (masked[pos] === '}') depth--
            pos++
          }
        }
        continue
      }
      const j = next(pos, '{};')
      if (j < 0 || masked[j] !== '{') {
        report('css-sin-llave', pos, { text: masked.slice(pos, j < 0 ? pos + 30 : j).trim().slice(0, 30) })
        pos = j < 0 ? masked.length : j + 1
        continue
      }
      const rule: CssRule = { selector: src.slice(pos, j).trim().replace(/\s+/g, ' '), media, line: lineAt(pos), bodyStart: j + 1, bodyEnd: masked.length, decls: [] }
      rules.push(rule)
      let k = j + 1
      for (;;) {
        const e = next(k, ';{}')
        if (e < 0) {
          report('css-falta-llave', pos, { selector: rule.selector })
          parseDecl(k, masked.length, rule.decls)
          return masked.length
        }
        if (masked[e] === '{') {
          // Empezó otra regla sin cerrar esta: lo que hay desde k es el selector siguiente.
          report('css-falta-llave', pos, { selector: rule.selector })
          rule.bodyEnd = k
          pos = k
          break
        }
        parseDecl(k, e, rule.decls)
        if (masked[e] === ';') k = e + 1
        else {
          rule.bodyEnd = e
          pos = e + 1
          break
        }
      }
    }
  }
  parseList(0, null)
  return { rules, error }
}

const sameSelector = (a: string, b: string): boolean => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim()

/** Última declaración de `prop` en la regla `selector` fuera de @media. */
export function getDeclaration(src: string, selector: string, prop: string): string | null {
  const rule = analyzeCss(src).rules.find((r) => r.media === null && sameSelector(r.selector, selector))
  return rule?.decls.filter((d) => d.prop === prop).at(-1)?.value ?? null
}

/** Escribe `prop: value` en la regla (la crea si no existe) y devuelve el CSS nuevo. */
export function setDeclaration(src: string, selector: string, prop: string, value: string): string {
  const rule = analyzeCss(src).rules.find((r) => r.media === null && sameSelector(r.selector, selector))
  if (!rule) return `${src.trimEnd()}${src.trim() ? '\n\n' : ''}${selector} {\n  ${prop}: ${value};\n}\n`
  const decl = rule.decls.filter((d) => d.prop === prop).at(-1)
  if (decl) return `${src.slice(0, decl.start)}${prop}: ${value}${src.slice(decl.valueEnd)}`
  const last = rule.decls.at(-1)
  const lineStart = src.lastIndexOf('\n', rule.bodyEnd - 1) + 1
  const multiline = src.slice(rule.bodyStart, rule.bodyEnd).includes('\n')
  const indent = last ? (/^[ \t]*/.exec(src.slice(src.lastIndexOf('\n', last.start - 1) + 1))?.[0] ?? '  ') : '  '
  // Si la última declaración no tenía ;, se le añade antes de escribir la nueva.
  const fixed = last && !last.semicolon ? `${src.slice(0, last.valueEnd)};${src.slice(last.valueEnd)}` : src
  const shift = last && !last.semicolon ? 1 : 0
  if (multiline && src.slice(lineStart, rule.bodyEnd).trim() === '') {
    const at = lineStart + shift
    return `${fixed.slice(0, at)}${indent}${prop}: ${value};\n${fixed.slice(at)}`
  }
  const at = rule.bodyEnd + shift
  const before = fixed.slice(0, at).trimEnd()
  return `${before} ${prop}: ${value}; ${fixed.slice(at)}`
}
