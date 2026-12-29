import { PseintError } from './errors'

export type TokKind = 'num' | 'str' | 'id' | 'kw' | 'op' | 'nl' | 'eof'
export interface Token {
  kind: TokKind
  /** kw: forma canónica en minúsculas sin tildes. id: texto original. */
  value: string
  line: number
}

/** Palabras reservadas (forma canónica). Alias → canónica. */
const KEYWORD_ALIASES: Record<string, string> = {
  algoritmo: 'algoritmo', finalgoritmo: 'finalgoritmo', proceso: 'algoritmo', finproceso: 'finalgoritmo',
  subproceso: 'subproceso', finsubproceso: 'finsubproceso', funcion: 'subproceso', finfuncion: 'finsubproceso',
  definir: 'definir', como: 'como',
  escribir: 'escribir', mostrar: 'escribir', imprimir: 'escribir', sin: 'sin', saltar: 'saltar',
  leer: 'leer',
  si: 'si', entonces: 'entonces', sino: 'sino', finsi: 'finsi',
  mientras: 'mientras', hacer: 'hacer', finmientras: 'finmientras',
  para: 'para', hasta: 'hasta', con: 'con', paso: 'paso', finpara: 'finpara',
  repetir: 'repetir', segun: 'segun',
  y: 'y', o: 'o', no: 'no', mod: 'mod',
  verdadero: 'verdadero', falso: 'falso',
  entero: 'entero', real: 'real', numero: 'real', numerico: 'real',
  cadena: 'cadena', texto: 'cadena', caracter: 'cadena', logico: 'logico',
}

/** Todas las palabras reservadas, ya normalizadas (para resaltado de sintaxis). */
export const RESERVED_WORDS: ReadonlySet<string> = new Set(Object.keys(KEYWORD_ALIASES))

/** Palabras que los alumnos ven y escriben (para sugerencias y autocompletado). */
export const KEYWORDS_DISPLAY = [
  'Algoritmo', 'FinAlgoritmo', 'SubProceso', 'FinSubProceso', 'Definir', 'Como', 'Escribir', 'Leer',
  'Si', 'Entonces', 'SiNo', 'FinSi', 'Mientras', 'Hacer', 'FinMientras', 'Para', 'Hasta', 'Con Paso', 'FinPara',
  'Y', 'O', 'NO', 'MOD', 'Verdadero', 'Falso', 'Entero', 'Real', 'Cadena', 'Logico',
]

/** Sin tildes y en minúsculas: "Lógico" == "logico". */
export const normalize = (word: string): string => word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const FIN_TARGETS = new Set(['si', 'mientras', 'para', 'algoritmo', 'proceso', 'subproceso', 'funcion'])
const OPERATORS = ['<-', '<=', '>=', '<>', '==', '!=', '=', '<', '>', '+', '-', '*', '/', '^', '%', '(', ')', ',', '&', '|', '~']
const WORD = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_][A-Za-zÁÉÍÓÚÜÑáéíóúüñ_0-9]*/y
const NUMBER = /\d+(\.\d+)?/y

export function lex(source: string): Token[] {
  const tokens: Token[] = []
  // Normaliza comillas tipográficas y la flecha unicode que llegan al copiar y pegar.
  const src = source.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/←/g, '<-').replace(/\r/g, '')
  let i = 0
  let line = 1
  const push = (kind: TokKind, value: string): void => void tokens.push({ kind, value, line })

  while (i < src.length) {
    const ch = src[i]!
    if (ch === '\n' || ch === ';') {
      push('nl', ch)
      if (ch === '\n') line++
      i++
      continue
    }
    if (ch === ' ' || ch === '\t') {
      i++
      continue
    }
    if (src.startsWith('//', i)) {
      while (i < src.length && src[i] !== '\n') i++
      continue
    }
    if (ch === '"' || ch === "'") {
      const end = src.indexOf(ch, i + 1)
      const eol = src.indexOf('\n', i + 1)
      if (end === -1 || (eol !== -1 && end > eol)) throw new PseintError('texto-sin-cerrar', line)
      push('str', src.slice(i + 1, end))
      i = end + 1
      continue
    }
    NUMBER.lastIndex = i
    const num = NUMBER.exec(src)
    if (num) {
      push('num', num[0])
      i += num[0].length
      continue
    }
    WORD.lastIndex = i
    const word = WORD.exec(src)
    if (word) {
      const text = word[0]
      if (/^_{3,}$/.test(text)) throw new PseintError('hueco', line)
      const norm = normalize(text)
      const kw = KEYWORD_ALIASES[norm]
      push(kw ? 'kw' : 'id', kw ?? text)
      i += text.length
      continue
    }
    const op = OPERATORS.find((o) => src.startsWith(o, i))
    if (op) {
      push('op', op)
      i += op.length
      continue
    }
    throw new PseintError('caracter-desconocido', line, { char: ch })
  }
  push('eof', '')
  return mergeFin(tokens)
}

/** "Fin Si" → "FinSi" (PSeInt acepta ambas formas). */
function mergeFin(tokens: Token[]): Token[] {
  const out: Token[] = []
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k]!
    const next = tokens[k + 1]
    if (t.kind === 'id' && normalize(t.value) === 'fin' && next && next.line === t.line && FIN_TARGETS.has(normalize(next.value))) {
      const canonical = KEYWORD_ALIASES[`fin${normalize(next.value)}`]!
      out.push({ kind: 'kw', value: canonical, line: t.line })
      k++
    } else out.push(t)
  }
  return out
}
