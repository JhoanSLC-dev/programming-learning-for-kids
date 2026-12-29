import type { AcceptanceCriterion, CriterionCheck } from './schema'
import type { RunResult } from '@/core/engines/types'
import { analyzeCss, type DomQuery, type ElementInfo, type JsValue } from '@/core/engines/sandbox'
import type { SqlCell, SqlRows } from '@/core/engines/sql'

export interface EvalInput {
  code: string
  result: RunResult
  /** Ejecuta el programa sin interfaz con entradas dadas (para io-case). */
  runWith?: (inputs: string[]) => RunResult
}

/** Salida del programa sin los ecos de lo que escribió el alumno. */
const outputLines = (r: RunResult): string[] => r.output.filter((o) => !o.echo).map((o) => o.text)
const sameLines = (a: string[], b: string[]): boolean => a.length === b.length && a.every((x, i) => x.trim() === b[i]!.trim())
const norm = (s: string): string => s.toLowerCase().replace(/\s+/g, ' ')
const includesAll = (out: string[], parts: string[]): boolean => {
  const all = norm(out.join('\n'))
  return parts.every((p) => all.includes(norm(p)))
}

const cleanValue = (v: string): string => v.trim().toLowerCase().replace(/\s+/g, ' ')
/** Elementos del selector, o null si no hay lectura del DOM o el código tiene errores. */
const domOf = (result: RunResult, selector: string): ElementInfo[] | null =>
  result.error === null && result.dom ? (result.dom[selector] ?? null) : null

const typeOf = (v: JsValue | undefined): string =>
  v === undefined ? 'missing' : v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v
const lengthOf = (v: JsValue | undefined): number => (Array.isArray(v) || typeof v === 'string' ? v.length : -1)
const parseJson = (text: string): JsValue | undefined => {
  try {
    return JSON.parse(text) as JsValue
  } catch {
    return undefined
  }
}

/** Filas comparables: sin mayúsculas ni espacios de más (3 y "3" valen lo mismo). */
const rowKey = (row: SqlCell[]): string => JSON.stringify(row.map((c) => (c === null ? null : norm(String(c)).trim())))
function sameRows(a: SqlRows, b: SqlRows, ordered: boolean): boolean {
  if (a.columns.length !== b.columns.length || a.rows.length !== b.rows.length) return false
  const ka = a.rows.map(rowKey)
  const kb = b.rows.map(rowKey)
  if (!ordered) {
    ka.sort()
    kb.sort()
  }
  return ka.every((k, i) => k === kb[i])
}
const rowsBetween = (r: SqlRows, min?: number, max?: number): boolean => (min === undefined || r.rows.length >= min) && (max === undefined || r.rows.length <= max)

export function checkPasses(check: CriterionCheck, input: EvalInput): boolean {
  // Comprobación tras un escenario: se evalúa sobre el resultado de ese escenario.
  if ('scenario' in check && check.scenario) {
    const sc = input.result.js?.scenarios[check.scenario]
    return sc ? checkPasses({ ...check, scenario: undefined }, { ...input, result: sc }) : false
  }
  const { code, result } = input
  const out = outputLines(result)
  const run = result.js?.run
  switch (check.kind) {
    case 'console-includes':
      return !!run && run.console.some((l) => norm(l.text).includes(norm(check.text)))
    case 'js-var': {
      if (!run || !(check.name in run.state)) return false
      const v = run.state[check.name]
      return (
        (!check.type || typeOf(v) === check.type) &&
        (check.minLength === undefined || lengthOf(v) >= check.minLength) &&
        (check.min === undefined || (typeof v === 'number' && v >= check.min)) &&
        (!check.includes || norm(JSON.stringify(v)).includes(norm(check.includes)))
      )
    }
    case 'storage-key': {
      const raw = run?.storage[check.key]
      if (raw === undefined) return false
      const v = check.minLength === undefined ? null : parseJson(raw)
      return (
        (check.minLength === undefined || (Array.isArray(v) && v.length >= check.minLength)) &&
        (!check.includes || norm(raw).includes(norm(check.includes))) &&
        (!check.excludes || !norm(raw).includes(norm(check.excludes)))
      )
    }
    case 'dom-count': {
      const els = domOf(result, check.selector)
      return els !== null && els.length >= (check.min ?? 1) && (check.max === undefined || els.length <= check.max)
    }
    case 'dom-text': {
      const els = domOf(result, check.selector) ?? []
      return els.some((e) => (!check.includes || norm(e.text).includes(norm(check.includes))) && (!check.minLength || e.text.length >= check.minLength))
    }
    case 'dom-attr': {
      const els = domOf(result, check.selector) ?? []
      const re = check.pattern ? new RegExp(check.pattern, 'i') : null
      return els.length > 0 && els.every((e) => {
        const v = e.attrs[check.attr]?.trim()
        return !!v && (!re || re.test(v))
      })
    }
    case 'style': {
      const els = domOf(result, check.selector) ?? []
      return els.length > 0 && els.every((e) => {
        const v = cleanValue(e.styles[check.prop] ?? '')
        return (
          (!check.equals || check.equals.map(cleanValue).includes(v)) &&
          (!check.notEquals || !check.notEquals.map(cleanValue).includes(v)) &&
          (check.minPx === undefined || parseFloat(v) >= check.minPx)
        )
      })
    }
    case 'css-rule': {
      const sel = check.selector ? new RegExp(check.selector, 'i') : null
      const val = check.value ? new RegExp(check.value, 'i') : null
      return analyzeCss(code).rules.some(
        (r) =>
          (check.inMedia === undefined || (r.media !== null) === check.inMedia) &&
          (!sel || sel.test(r.selector)) &&
          r.decls.some((d) => d.prop === check.prop.toLowerCase() && (!val || val.test(d.value))),
      )
    }
    case 'http-listening':
      return result.http?.server.listening === true
    case 'http-route':
      return !!result.http?.server.routes.some((r) => r.method === check.method && r.path === check.path)
    case 'http-response': {
      const res = result.http?.cases[check.case]?.at(-1)?.response
      if (!res) return false
      const text = norm(typeof res.body === 'string' ? res.body : JSON.stringify(res.body))
      const items = Array.isArray(res.body) ? res.body.length : -1
      return (
        (check.status === undefined || res.status === check.status) &&
        (!check.includes || text.includes(norm(check.includes))) &&
        (!check.excludes || !text.includes(norm(check.excludes))) &&
        (check.minItems === undefined || items >= check.minItems) &&
        (check.maxItems === undefined || (items >= 0 && items <= check.maxItems))
      )
    }
    case 'sql-result': {
      if (result.error !== null) return false
      const ref = check.sameAs ? result.sql?.references[check.sameAs] : undefined
      return (result.sql?.statements ?? []).some((r) => {
        if (r.kind !== 'rows') return false
        const text = norm(JSON.stringify(r.rows))
        return (
          (!check.columns || JSON.stringify(r.columns.map(norm)) === JSON.stringify(check.columns.map(norm))) &&
          rowsBetween(r, check.minRows, check.maxRows) &&
          (!check.includes || text.includes(norm(check.includes))) &&
          (!check.excludes || !text.includes(norm(check.excludes))) &&
          (!check.sameAs || (!!ref && sameRows(r, ref, check.ordered === true)))
        )
      })
    }
    case 'sql-state': {
      const r = result.error === null ? result.sql?.probes[check.query] : undefined
      if (!r) return false
      return rowsBetween(r, check.minRows, check.maxRows) && (!check.equals || sameRows(r, { columns: r.columns, rows: check.equals, truncated: false }, true))
    }
    case 'db-state': {
      if (result.error !== null) return false
      const state = check.case ? result.http?.db?.[check.case] : result.serverDb
      const r = state?.probes[check.query]
      if (!r) return false
      return rowsBetween(r, check.minRows, check.maxRows) && (!check.equals || sameRows(r, { columns: r.columns, rows: check.equals, truncated: false }, true))
    }
    case 'runs-clean':
      return result.error === null
    case 'output-equals':
      return result.error === null && sameLines(out, check.lines)
    case 'output-not-equals':
      return result.error === null && out.length > 0 && !sameLines(out, check.lines)
    case 'output-includes':
      return includesAll(out, [check.text])
    case 'output-min-lines':
      return result.error === null && out.length >= check.count
    case 'code-matches':
      return (code.match(new RegExp(check.pattern, 'gim')) ?? []).length >= (check.min ?? 1)
    case 'code-not-matches':
      return !new RegExp(check.pattern, 'im').test(code)
    case 'stage-goal':
      return result.error === null && result.stage?.reachedGoal === true
    case 'io-case': {
      if (!input.runWith) return false
      const r = input.runWith(check.inputs)
      if (r.error) return false
      const lines = outputLines(r)
      const all = norm(lines.join('\n'))
      return (
        (!check.lines || sameLines(lines, check.lines)) &&
        (!check.includes || includesAll(lines, check.includes)) &&
        (!check.excludes || check.excludes.every((x) => !all.includes(norm(x))))
      )
    }
  }
}

/** Devuelve los ids de criterios que pasan TODAS sus comprobaciones. */
export function evaluateCriteria(criteria: AcceptanceCriterion[], input: EvalInput): string[] {
  return criteria.filter((c) => c.checks.every((ch) => checkPasses(ch, input))).map((c) => c.id)
}

/**
 * Consultas al DOM que necesitan estos criterios (una por selector, con atributos y estilos unidos).
 * `scenario`: solo las comprobaciones que se miran después de ese escenario (sin él: la carga inicial).
 */
export function domQueries(criteria: AcceptanceCriterion[], scenario?: string): DomQuery[] {
  const map = new Map<string, DomQuery>()
  for (const c of criteria)
    for (const k of c.checks) {
      if (k.kind !== 'dom-count' && k.kind !== 'dom-text' && k.kind !== 'dom-attr' && k.kind !== 'style') continue
      if (('scenario' in k ? k.scenario : undefined) !== scenario) continue
      const q = map.get(k.selector) ?? { selector: k.selector, attrs: [], props: [] }
      if (k.kind === 'dom-attr' && !q.attrs.includes(k.attr)) q.attrs.push(k.attr)
      if (k.kind === 'style' && !q.props.includes(k.prop)) q.props.push(k.prop)
      map.set(k.selector, q)
    }
  return [...map.values()]
}

/** Escenarios que de verdad usan estos criterios (los demás no se juegan). */
export function usedScenarios(criteria: AcceptanceCriterion[]): string[] {
  const ids = new Set<string>()
  for (const c of criteria) for (const k of c.checks) if ('scenario' in k && k.scenario) ids.add(k.scenario)
  return [...ids]
}

/** Casos del servidor que de verdad usan estos criterios (los demás no se juegan). */
export function usedCases(criteria: AcceptanceCriterion[]): string[] {
  const ids = new Set<string>()
  for (const c of criteria) for (const k of c.checks) if (k.kind === 'http-response' || (k.kind === 'db-state' && k.case)) ids.add(k.case!)
  return [...ids]
}

/** Consultas sobre la base del servidor que piden estos criterios (Etapa 7). */
export function dbProbes(criteria: AcceptanceCriterion[]): string[] {
  const out = new Set<string>()
  for (const c of criteria) for (const k of c.checks) if (k.kind === 'db-state') out.add(k.query)
  return [...out]
}

/** Consultas SQL que piden estos criterios: sobre la base del alumno (probes) y sobre los datos iniciales (references). */
export function sqlQueries(criteria: AcceptanceCriterion[]): { probes: string[]; references: string[] } {
  const probes = new Set<string>()
  const references = new Set<string>()
  for (const c of criteria)
    for (const k of c.checks) {
      if (k.kind === 'sql-state') probes.add(k.query)
      if (k.kind === 'sql-result' && k.sameAs) references.add(k.sameAs)
    }
  return { probes: [...probes], references: [...references] }
}
