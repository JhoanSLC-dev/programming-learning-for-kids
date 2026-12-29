import type { EngineError } from '../types'

/**
 * Herramientas estáticas para el app.js del alumno (TS puro, nunca ejecuta código):
 * - topLevelNames: variables de primer nivel que el Visualizador de memoria vigila.
 * - protectLoops: guarda anti-bucle infinito en la condición de cada ciclo.
 * - classifyJsError: error del navegador → código del Traductor Humano.
 */

export const LOOP_MARKER = '__tc_bucle_infinito__'
export const LOOP_LIMIT = 100_000

/** Recorre el código saltando textos, comentarios y plantillas; `visit` recibe cada posición de código. */
function scan(src: string, visit: (i: number, depth: number) => number | void): void {
  let depth = 0
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!
    const n = src[i + 1]
    if (c === '/' && n === '/') {
      i = src.indexOf('\n', i)
      if (i < 0) return
      continue
    }
    if (c === '/' && n === '*') {
      const end = src.indexOf('*/', i + 2)
      if (end < 0) return
      i = end + 1
      continue
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1
      i = j
      continue
    }
    const skip = visit(i, depth)
    if (typeof skip === 'number') {
      i = skip
      continue
    }
    if (c === '{' || c === '(' || c === '[') depth++
    else if (c === '}' || c === ')' || c === ']') depth = Math.max(0, depth - 1)
  }
}

/** Cajas declaradas con let/const/var en el primer nivel (máx. 12). Las funciones no se vigilan. */
export function topLevelNames(js: string): string[] {
  const names = new Set<string>()
  scan(js, (i, depth) => {
    if (depth !== 0 || (i > 0 && /[\w$.]/.test(js[i - 1]!))) return
    // let a = 1, b = 2 → a y b (las comas dentro de [ ], ( ) o { } no empiezan otra declaración)
    const decl = /^(?:let|const|var)\s+([^;\n]*)/.exec(js.slice(i, i + 300))
    if (decl) for (const part of decl[1]!.split(',')) {
      const n = /^\s*([A-Za-z_$][\w$]*)\s*(=|$)/.exec(part)
      if (n) names.add(n[1]!)
    }
  })
  return [...names].slice(0, 12)
}

/** Guarda como expresión: cuenta una vuelta y lanza el error si se pasó del límite. */
const LOOP_GUARD = `(++__tcLoops>${LOOP_LIMIT}&&(function(){throw new Error('${LOOP_MARKER}')})())`

/**
 * Cuenta las vueltas de cada ciclo dentro de su condición: `while (guarda,cond)` y
 * `for (a; guarda,cond; b)`. Así protege igual con llaves, sin llaves y en `do … while`.
 * No cambia los números de línea. `for…of` y `for…in` terminan solos y quedan igual.
 */
export function protectLoops(js: string): string {
  const inserts: { at: number; text: string }[] = []
  scan(js, (i) => {
    if (i > 0 && /[\w$.]/.test(js[i - 1]!)) return
    const head = /^(for|while)\s*\(/.exec(js.slice(i, i + 12))
    if (!head) return
    const open = i + head[0].length
    if (head[1] === 'while') {
      inserts.push({ at: open, text: `${LOOP_GUARD},` })
      return
    }
    // for clásico: la condición está entre el primer y el segundo ; de su paréntesis.
    const semis: number[] = []
    let end = -1
    scan(js.slice(open), (k, depth) => {
      if (end >= 0) return
      if (depth === 0 && js[open + k] === ';') semis.push(open + k)
      if (depth === 0 && js[open + k] === ')') end = open + k
    })
    if (end < 0 || semis.length < 2 || semis[1]! > end) return
    const empty = js.slice(semis[0]! + 1, semis[1]).trim() === ''
    inserts.push({ at: semis[0]! + 1, text: empty ? `${LOOP_GUARD},true` : `${LOOP_GUARD},` })
  })
  inserts.sort((a, b) => b.at - a.at)
  let out = js
  for (const { at, text } of inserts) out = `${out.slice(0, at)}${text}${out.slice(at)}`
  return inserts.length ? `var __tcLoops=0;${out}` : out
}

/** `where`: "En la línea 3" o "En tu código" (algunos errores no traen línea). */
const err = (code: string, line: number | null, raw: string, data: Record<string, string> = {}): EngineError => ({
  code,
  line,
  raw,
  data: { where: line ? `En la línea ${line}` : 'En tu código', ...data },
})

/** Un escenario de revisión no encontró el elemento que debía usar. */
export const missingElement = (selector: string): EngineError => err('js-falta-elemento', null, `missing: ${selector}`, { word: selector })

/** Traduce el nombre y mensaje de un error del navegador (Chrome, Firefox o jsdom). */
export function classifyJsError(name: string, message: string, line: number | null): EngineError {
  const raw = `${name}: ${message}`.slice(0, 300)
  const msg = message.replace(/^Uncaught\s+/, '').replace(/^\w*Error:\s*/, '').replace(/^Failed to execute '\w+' on '\w+':\s*/, '')
  if (msg.includes(LOOP_MARKER)) return err('js-bucle-infinito', line, raw)
  let m: RegExpExecArray | null
  if ((m = /(?:Cannot (?:read|set) propert(?:y|ies) of (null|undefined)(?: \((?:reading|setting) '([^']*)'\))?)|(?:(\S+) is (null|undefined))/.exec(msg)))
    return err('js-null', line, raw, { word: m[2] ?? m[3] ?? '', value: m[1] ?? m[4] ?? 'null' })
  if ((m = /([\w$.]+) is not defined/.exec(msg))) return err('js-referencia', line, raw, { word: m[1]! })
  if ((m = /([\w$.]+(?:\(\.\.\.\))?) is not a function/.exec(msg))) return err('js-no-funcion', line, raw, { word: m[1]!.replace('(...)', '') })
  if (/Assignment to constant variable|invalid assignment to const/.test(msg)) return err('js-constante', line, raw)
  if (name === 'SyntaxError' && /JSON/i.test(msg)) return err('js-json', line, raw)
  if (/^Failed to fetch$/.test(msg)) return err('js-fetch', line, raw)
  if (/body stream already read/.test(msg)) return err('js-fetch-leido', line, raw)
  if (name === 'SyntaxError') return err('js-sintaxis', line, raw, { word: (/Unexpected token '?([^'\s]+)'?/.exec(msg)?.[1] ?? '') })
  if (name === 'TypeError') return err('js-tipo', line, raw, { word: msg.slice(0, 80) })
  return err('js-error', line, raw, { word: msg.slice(0, 120) })
}
