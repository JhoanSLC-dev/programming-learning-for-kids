import type { EngineError, RunResult } from '../types'
import { analyzeHtml } from './html-lint'
import { analyzeCss } from './css-parse'
import { inspectInHiddenFrame, type InspectRequest, type Inspection } from './host'
import { classifyJsError, missingElement } from './js-tools'
import type { JsRun } from './runtime'

export { SandboxHost, type SandboxHandlers, type PageServer, type InspectRequest, type InspectScenario, type Inspection, type FrameSnapshot } from './host'
export { topLevelNames, protectLoops, classifyJsError, missingElement, LOOP_MARKER } from './js-tools'
export { jsRuntime, withRuntime, ELEMENT_MARK, type ScenarioStep, type JsRun, type JsValue, type ConsoleLine, type JsErrorInfo, type RuntimeConfig } from './runtime'
export { analyzeHtml } from './html-lint'
export { analyzeCss, getDeclaration, setDeclaration, type CssRule, type CssDecl } from './css-parse'
export { collectSnapshot, type DomQuery, type DomSnapshot, type ElementInfo, type TreeNode } from './collect'

export type WebFile = 'html' | 'css' | 'js'
export interface WebRunOptions {
  web?: { file: WebFile }
}

/** Une HTML y CSS en un solo documento: el CSS va en un <style> interno al final del <head>. */
export function composeDocument(html: string, css: string): string {
  if (!css.trim()) return html
  const style = `<style data-tc-internal>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`
  if (/<\/head\s*>/i.test(html)) return html.replace(/<\/head\s*>/i, (m) => `${style}${m}`)
  if (/<body[\s>]/i.test(html)) return html.replace(/<body[\s>]/i, (m) => `${style}${m}`)
  return html.replace(/^(\s*<!doctype[^>]*>)?/i, (m) => `${m}${style}`)
}

/**
 * Motor sin interfaz: revisa el archivo editado y devuelve su primer error humano.
 * JavaScript no se revisa aquí (ni se ejecuta): sus errores llegan desde el iframe.
 */
export function runWeb(code: string, opts: WebRunOptions = {}): RunResult {
  const file = opts.web?.file ?? 'html'
  const error = file === 'js' ? null : file === 'css' ? analyzeCss(code).error : analyzeHtml(code).error
  return { output: [], trace: [], error, frames: [], stage: null }
}

/** Inspector del DOM. En la app: iframe sandbox oculto. Los tests lo cambian por jsdom. */
export type Inspector = (html: string, req: InspectRequest) => Promise<Inspection>
let inspector: Inspector = inspectInHiddenFrame
export function setInspector(next: Inspector): void {
  inspector = next
}
export const inspectWeb: Inspector = (html, req) => (req.queries.length || req.js ? inspector(html, req) : Promise.resolve({ dom: {} }))

/** Primer error de JavaScript, ya clasificado para el Traductor Humano. */
export function jsErrorOf(run: Pick<JsRun, 'errors'>): EngineError | null {
  const e = run.errors[0]
  return e ? classifyJsError(e.name, e.message, e.line) : null
}

/** Une la lectura del iframe con el resultado del análisis estático. */
export function withInspection(base: RunResult, ins: Inspection): RunResult {
  const out: RunResult = { ...base, dom: ins.dom }
  if (!ins.js) return out
  const { scenarios, db, ...run } = ins.js
  if (db !== undefined) out.serverDb = db
  const sc: Record<string, RunResult> = {}
  for (const [key, s] of Object.entries(scenarios)) {
    const sjs = s.js ?? { console: [], errors: [], state: {}, storage: {}, notices: [] }
    const error = base.error ?? jsErrorOf(sjs) ?? (s.missing[0] ? missingElement(s.missing[0]) : null)
    sc[key] = { output: [], trace: [], frames: [], stage: null, error, dom: s.dom, js: { run: sjs, scenarios: {} }, ...(s.db !== undefined ? { serverDb: s.db } : {}) }
  }
  // El error que ve el alumno: el de la carga, o el primero que lanzó su JS al usar la página.
  // Un elemento que falta (algo aún sin hacer) solo hace fallar los criterios de ese escenario.
  const used = Object.values(sc).map((r) => r.error).find((e) => e && e.code !== 'js-falta-elemento')
  out.error = base.error ?? jsErrorOf(run) ?? used ?? null
  out.js = { run, scenarios: sc }
  return out
}
