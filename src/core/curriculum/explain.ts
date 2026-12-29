import type { AcceptanceCriterion, CriterionCheck, Lesson, Scenario } from './schema'
import { checkPasses, type EvalInput } from './evaluate'
import type { ElementInfo, JsValue } from '@/core/engines/sandbox'
import type { SqlRows } from '@/core/engines/sql'

/**
 * Por qué un objetivo todavía no se cumple, en palabras llanas: qué se probó, qué se esperaba y
 * qué pasó de verdad. Describe lo observado; nunca dice qué código escribir.
 */
const quote = (s: string): string => `«${s.replace(/^"([^"]*)"$/, '$1')}»`
const clip = (s: string, max = 70): string => (s.length > max ? `${s.slice(0, max - 1)}…` : s)
const list = (items: string[]): string => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`)
const count = (n: number, one: string, many: string): string => `${n === 0 ? 'ningún' : n} ${n > 1 ? many : one}`
const times = (n: number): string => (n === 0 ? 'ninguna vez' : n === 1 ? '1 vez' : `${n} veces`)
const flat = (s: string): string => s.toLowerCase().replace(/\s+/g, ' ')
const show = (v: JsValue | undefined): string => clip(typeof v === 'string' ? v : JSON.stringify(v ?? null))

/** `ul > li` → "<li> dentro de <ul>"; #id y .clase quedan como se escriben en CSS. */
export function describeSelector(selector: string): string {
  const parts = selector.split(/\s*>\s*|\s+/).filter(Boolean)
  const simple = parts.map((p) => (/^[a-z][a-z0-9]*$/.test(p) ? `<${p}>` : p))
  return /[[\]:,+~]/.test(selector) ? selector : simple.reverse().join(' dentro de ')
}

const outputOf = (lines: { text: string; echo?: boolean }[]): string => {
  const out = lines.filter((o) => !o.echo).map((o) => o.text)
  return out.length ? `apareció ${quote(clip(out.join(' / '), 90))}` : 'no apareció nada'
}

function stepsText(sc: Scenario | undefined): string {
  if (!sc) return 'Usé tu página'
  const text = sc.steps.map((s) => (s.do === 'click' ? `hice clic en ${s.selector}` : s.do === 'type' ? `escribí ${quote(s.text)} en ${s.selector}` : 'recargué la página'))
  const joined = list(text)
  return joined.charAt(0).toUpperCase() + joined.slice(1)
}

const rowsText = (r: SqlRows): string => `${r.rows.length === 1 ? '1 fila' : `${r.rows.length} filas`}`
const wantRows = (min?: number, max?: number): string | null =>
  min === undefined && max === undefined ? null : min === max ? `${min}` : min === undefined ? `${max} como máximo` : max === undefined ? `al menos ${min}` : `entre ${min} y ${max}`
const cells = (r: SqlRows): string => clip(r.rows.slice(0, 3).map((row) => row.map((c) => c ?? 'NULL').join(', ')).join(' / '), 80)

function explainDom(check: Extract<CriterionCheck, { kind: 'dom-count' | 'dom-text' | 'dom-attr' | 'style' }>, els: ElementInfo[]): string {
  const what = describeSelector(check.selector)
  if (check.kind === 'dom-count') {
    const min = check.min ?? 1
    if (els.length < min) return `En tu página encontré ${count(els.length, 'elemento', 'elementos')} ${what}; se ${min === 1 ? 'necesita 1' : `necesitan ${min}`}.`
    return `En tu página encontré ${els.length} ${what}; ${check.max === 0 ? 'no debería haber ninguno' : `el máximo es ${check.max}`}.`
  }
  if (els.length === 0) return `No encontré ${what} en tu página.`
  if (check.kind === 'dom-text') {
    const got = quote(clip(els[0]!.text.trim() || 'vacío'))
    return check.includes ? `Esperaba ver ${quote(check.includes)} en ${what}, pero dice ${got}.` : `El texto de ${what} es muy corto: dice ${got} y necesita al menos ${check.minLength} letras.`
  }
  if (check.kind === 'dom-attr') {
    const bad = els.find((e) => !e.attrs[check.attr]?.trim())
    return bad ? `A un ${what} le falta el atributo ${check.attr}.` : `El atributo ${check.attr} de ${what} tiene ${quote(clip(els[0]!.attrs[check.attr] ?? ''))} y no es lo que pide el objetivo.`
  }
  const value = els[0]!.styles[check.prop] || 'sin valor'
  return `Ahora ${check.prop} de ${what} vale ${quote(value)}${check.minPx !== undefined ? ` y debe ser de al menos ${check.minPx}px` : ' y no es lo que pide el objetivo'}.`
}

/** Explicación de una comprobación que NO pasa (null: ya lo explica la Lupa de errores). */
export function explainCheck(check: CriterionCheck, input: EvalInput, lesson: Lesson): string | null {
  const { result, code } = input
  if (result.error) return null
  if ('scenario' in check && check.scenario) {
    const sc = result.js?.scenarios[check.scenario]
    const did = stepsText(lesson.web?.scenarios?.find((s) => s.id === check.scenario))
    if (!sc) return `${did}, pero tu página no respondió.`
    const why = explainCheck({ ...check, scenario: undefined }, { ...input, result: sc }, lesson)
    return why ? `${did}. ${why}` : `${did}, y la página tuvo un error.`
  }
  const run = result.js?.run
  switch (check.kind) {
    case 'runs-clean':
      return null
    case 'output-equals':
      return `Esperaba ver ${quote(clip(check.lines.join(' / '), 90))}, pero ${outputOf(result.output)}.`
    case 'output-not-equals':
      return `Tu programa sigue mostrando lo mismo que al principio: ${outputOf(result.output)}.`
    case 'output-includes':
      return `Esperaba ver ${quote(check.text)}, pero ${outputOf(result.output)}.`
    case 'output-min-lines': {
      const n = result.output.filter((o) => !o.echo).length
      return `Tu programa mostró ${count(n, 'mensaje', 'mensajes')}; se necesitan al menos ${check.count}.`
    }
    case 'io-case': {
      const r = input.runWith?.(check.inputs)
      const tried = check.inputs.length ? `Probé respondiendo ${list(check.inputs.map(quote))}` : 'Probé tu programa otra vez'
      if (!r) return null
      if (r.error) return `${tried} y el programa se detuvo antes de terminar${r.error.line ? ` (línea ${r.error.line})` : ''}.`
      const seen = flat(r.output.filter((o) => !o.echo).map((o) => o.text).join('\n'))
      const missing = (check.includes ?? []).filter((x) => !seen.includes(flat(x)))
      if (missing.length) return `${tried}. Esperaba ver ${list(missing.map(quote))}, pero ${outputOf(r.output)}.`
      const extra = (check.excludes ?? []).filter((x) => seen.includes(flat(x)))
      if (extra.length) return `${tried}. No debía aparecer ${list(extra.map(quote))}, pero ${outputOf(r.output)}.`
      return `${tried}. Esperaba ver ${quote(clip((check.lines ?? []).join(' / '), 90))}, pero ${outputOf(r.output)}.`
    }
    case 'stage-goal':
      return result.stage?.crashed ? 'El robot chocó antes de llegar a la meta.' : 'El robot se detuvo sin llegar a la meta.'
    case 'code-matches': {
      // Patrones de una sola palabra (^\s*Leer\b): se puede contar y decir cuál.
      const word = /^\^\\s\*(\w+)\\b$/.exec(check.pattern)?.[1]
      const n = (code.match(new RegExp(check.pattern, 'gim')) ?? []).length
      if (word) return `Usaste ${word} ${times(n)}; se ${(check.min ?? 1) === 1 ? 'necesita 1' : `necesitan ${check.min}`}.`
      return n > 0 ? `Lo encontré ${times(n)} en tu código; se necesitan ${check.min}.` : 'En tu código todavía no encuentro lo que pide este objetivo. Léelo otra vez, palabra por palabra.'
    }
    case 'code-not-matches':
      return 'En tu código todavía está el texto del ejemplo: cámbialo por el tuyo.'
    case 'dom-count':
    case 'dom-text':
    case 'dom-attr':
    case 'style':
      return explainDom(check, result.dom?.[check.selector] ?? [])
    case 'css-rule':
      return `No encontré ${check.prop}${check.value ? ' con el valor que pide el objetivo' : ''} en la regla correcta${check.inMedia ? ', dentro de @media' : check.selector ? ` (busca ${check.selector.replace(/[\\^$]/g, '')})` : ''}.`
    case 'console-includes':
      return `Esperaba ver ${quote(check.text)} en la Consola, pero ${outputOf((run?.console ?? []).map((l) => ({ text: l.text })))}.`
    case 'js-var': {
      if (!run || !(check.name in run.state)) return `No encontré la variable ${check.name}. ¿Está escrita igualita?`
      const v = run.state[check.name]
      const size = Array.isArray(v) && check.minLength !== undefined && v.length < check.minLength ? ` Tiene ${v.length} y se necesitan ${check.minLength}.` : ''
      return `La variable ${check.name} vale ${quote(show(v))} y no es lo que pide el objetivo.${size}`
    }
    case 'storage-key': {
      const raw = run?.storage[check.key]
      return raw === undefined ? `En localStorage no hay nada guardado con la clave ${quote(check.key)}.` : `En localStorage, ${quote(check.key)} guarda ${quote(clip(raw))} y no es lo que pide el objetivo.`
    }
    case 'http-listening':
      return 'Tu servidor no se encendió: no escuché ningún app.listen.'
    case 'http-route':
      return `Tu servidor no tiene la ruta ${check.method} ${check.path}. Tiene: ${list((result.http?.server.routes ?? []).map((r) => `${r.method} ${r.path}`)) || 'ninguna'}.`
    case 'http-response': {
      const requests = lesson.http?.cases.find((c) => c.id === check.case)?.requests ?? []
      const tried = `Pedí ${list(requests.map((r) => `${r.method} ${r.path}`))}`
      const res = result.http?.cases[check.case]?.at(-1)?.response
      if (!res) return `${tried}, pero tu servidor no respondió.`
      const got = `tu servidor respondió ${res.status} con ${quote(show(res.body))}`
      if (check.status !== undefined && res.status !== check.status) return `${tried}. Esperaba el código ${check.status}, pero ${got}.`
      const text = flat(typeof res.body === 'string' ? res.body : JSON.stringify(res.body))
      if (check.includes && !text.includes(flat(check.includes))) return `${tried}. Esperaba ver ${quote(check.includes)}, pero ${got}.`
      if (check.excludes && text.includes(flat(check.excludes))) return `${tried}. No debía aparecer ${quote(check.excludes)}, pero ${got}.`
      const n = Array.isArray(res.body) ? res.body.length : null
      return n === null ? `${tried}. Esperaba una lista, pero ${got}.` : `${tried}. Esperaba ${wantRows(check.minItems, check.maxItems)} en la lista, pero llegaron ${n}.`
    }
    case 'sql-result': {
      const last = (result.sql?.statements ?? []).filter((r) => r.kind === 'rows').at(-1)
      if (!last) return 'Ninguna de tus consultas mostró una tabla: falta un SELECT.'
      const cols = check.columns
      if (cols && flat(JSON.stringify(last.columns)) !== flat(JSON.stringify(cols))) return `Tu consulta muestra las columnas ${list(last.columns)}; se esperaban ${list(cols)}, en ese orden.`
      const ref = check.sameAs ? result.sql?.references[check.sameAs] : null
      if (ref && ref.rows.length !== last.rows.length) return `Tu consulta devolvió ${rowsText(last)}; se esperaban ${ref.rows.length}.`
      if (ref && ref.columns.length !== last.columns.length) return `Tu consulta muestra ${last.columns.length} columnas; se esperaban ${ref.columns.length}.`
      const want = wantRows(check.minRows, check.maxRows)
      if (want && !checkPasses({ kind: 'sql-result', minRows: check.minRows, maxRows: check.maxRows }, input)) return `Tu consulta devolvió ${rowsText(last)}; se esperaban ${want}.`
      return `Tu consulta devolvió ${rowsText(last)} (${cells(last)}), pero ${check.ordered ? 'el orden o los datos no son' : 'no son'} los que pide el objetivo.`
    }
    case 'sql-state':
    case 'db-state': {
      const r = check.kind === 'sql-state' ? result.sql?.probes[check.query] : (check.case ? result.http?.db?.[check.case] : result.serverDb)?.probes[check.query]
      if (!r) return 'Revisé la base de datos y todavía no existe la tabla o la columna que pide el objetivo.'
      const want = wantRows(check.minRows, check.maxRows) ?? (check.equals && check.equals.length !== r.rows.length ? String(check.equals.length) : null)
      if (want) return `Revisé cómo quedó la base: encontré ${rowsText(r)} y se esperaban ${want}.`
      return `Revisé cómo quedó la base: encontré ${quote(cells(r) || 'nada')} y no es lo que pide el objetivo.`
    }
  }
}

/** Una explicación por cada criterio sin cumplir (la de su primera comprobación que falla). */
export function explainCriteria(lesson: Lesson, input: EvalInput): Record<string, string> {
  const out: Record<string, string> = {}
  const explain = (c: AcceptanceCriterion): void => {
    const failing = c.checks.find((k) => !checkPasses(k, input))
    const why = failing && explainCheck(failing, input, lesson)
    if (why) out[c.id] = why
  }
  lesson.criteria.forEach(explain)
  return out
}
