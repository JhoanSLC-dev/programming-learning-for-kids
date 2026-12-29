import { StreamLanguage, type StreamParser } from '@codemirror/language'
import type { CompletionContext, CompletionResult, CompletionSource } from '@codemirror/autocomplete'
import { RESERVED_WORDS, normalize } from '@/core/engines/pseint'

/** Resaltado de PSeInt para CodeMirror (modo stream: ligero y suficiente). */
const parser: StreamParser<null> = {
  name: 'pseint',
  token(stream) {
    if (stream.eatSpace()) return null
    if (stream.match('//')) {
      stream.skipToEnd()
      return 'comment'
    }
    if (stream.match(/^"[^"]*"?/) || stream.match(/^'[^']*'?/)) return 'string'
    if (stream.match(/^\d+(\.\d+)?/)) return 'number'
    if (stream.match(/^_{3,}/)) return 'invalid'
    if (stream.match(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_][A-Za-zÁÉÍÓÚÜÑáéíóúüñ_0-9]*/)) {
      const w = normalize(stream.current())
      if (w === 'verdadero' || w === 'falso') return 'bool'
      return RESERVED_WORDS.has(w) ? 'keyword' : 'variableName'
    }
    if (stream.match(/^(<-|<=|>=|<>|[+\-*/^%=<>&|~])/)) return 'operator'
    stream.next()
    return null
  },
  languageData: { commentTokens: { line: '//' } },
}

export const pseintLanguage = StreamLanguage.define(parser)

const WORD = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_][A-Za-zÁÉÍÓÚÜÑáéíóúüñ_0-9]*/

/** Nombres de variables del documento (asignaciones, Definir, Leer y Para). */
export function variablesIn(doc: string): string[] {
  const names = new Set<string>()
  for (const m of doc.matchAll(/([A-Za-zÁÉÍÓÚÜÑáéíóúüñ_]\w*)\s*<-/g)) names.add(m[1]!)
  for (const m of doc.matchAll(/(?:Definir|Leer)\s+([^\n]+?)(?:\s+Como\b|$)/gim))
    for (const n of m[1]!.split(',')) if (WORD.test(n.trim())) names.add(n.trim())
  return [...names].filter((n) => !RESERVED_WORDS.has(normalize(n)))
}

/** Autocompletado progresivo: solo las palabras ya presentadas en la lección + variables del alumno. */
export function pseintCompletions(words: readonly string[]): CompletionSource {
  return (ctx: CompletionContext): CompletionResult | null => {
    const word = ctx.matchBefore(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_0-9]+/)
    if (!word || (word.from === word.to && !ctx.explicit)) return null
    const vars = variablesIn(ctx.state.doc.toString()).filter((v) => v !== word.text)
    return {
      from: word.from,
      options: [...words.map((label) => ({ label, type: 'keyword' })), ...vars.map((label) => ({ label, type: 'variable' }))],
      validFor: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_0-9]*$/,
    }
  }
}
