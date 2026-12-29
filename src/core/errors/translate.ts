import type { ErrorRule } from '@/core/curriculum/schema'
import type { EngineError } from '@/core/engines/types'
import { ERROR_CATALOG, FALLBACK_RULE } from './catalog'

export interface HumanError {
  line: number | null
  title: string
  /** Capa 1: inmediata, en lenguaje llano. */
  explanation: string
  expected: string
  /** Capa 2: pista concreta, se muestra bajo demanda o tras 2 intentos fallidos. */
  hint: string
  raw: string
}

/** Intentos fallidos a partir de los cuales la Capa 2 se abre sola. */
export const AUTO_HINT_AFTER = 2

const fill = (template: string, vars: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '?')

export function translateError(error: EngineError, lessonRules: ErrorRule[] = []): HumanError {
  const rule = lessonRules.find((r) => r.code === error.code) ?? ERROR_CATALOG.find((r) => r.code === error.code) ?? FALLBACK_RULE
  const vars = { ...error.data, line: error.line === null ? '?' : String(error.line) }
  return {
    line: error.line,
    title: fill(rule.title, vars),
    explanation: fill(rule.explanation, vars),
    expected: fill(rule.expected, vars),
    hint: fill(rule.hint, vars),
    raw: error.raw,
  }
}
