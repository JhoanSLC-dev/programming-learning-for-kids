import { describe, expect, it } from 'vitest'
import { snapshotOf } from './helpers/web'
import { analyzeCss, analyzeHtml, composeDocument, getDeclaration, setDeclaration } from '@/core/engines/sandbox'
import { parseChildMessage } from '@/core/engines/sandbox/protocol'
import { checkPasses, domQueries } from '@/core/curriculum/evaluate'
import type { CriterionCheck } from '@/core/curriculum/schema'
import type { RunResult } from '@/core/engines'

const html = (src: string) => analyzeHtml(src).error
const css = (src: string) => analyzeCss(src).error

describe('analizador de HTML', () => {
  it('acepta HTML bien formado (vacíos, comentarios, doctype, texto con <)', () => {
    expect(html('<!DOCTYPE html>\n<html><head><title>a < b</title></head><body><!-- <p> -->\n<p>3 < 5<br><img src="x.png" alt="x"></p></body></html>')).toBeNull()
  })
  it('detecta etiqueta sin cerrar en la línea donde se abre', () => {
    expect(html('<ul>\n  <li>uno</li>\n  <li>dos\n</ul>')).toMatchObject({ code: 'html-mal-anidada', line: 4, data: { tag: 'ul', open: 'li' } })
    expect(html('<main>\n<h1>Hola</h1>')).toMatchObject({ code: 'html-sin-cerrar', line: 1, data: { tag: 'main' } })
  })
  it('detecta mala anidación y cierres sobrantes', () => {
    expect(html('<p><strong><em>x</strong></em></p>')).toMatchObject({ code: 'html-mal-anidada', data: { tag: 'strong', open: 'em' } })
    expect(html('<p>x</p></div>')).toMatchObject({ code: 'html-cierre-sobrante', data: { tag: 'div' } })
    expect(html('<img src="a.png"></img>')).toMatchObject({ code: 'html-cierre-vacio', data: { tag: 'img' } })
  })
  it('sugiere el nombre correcto de etiquetas mal escritas o en español', () => {
    expect(html('<pp>hola</pp>')).toMatchObject({ code: 'html-etiqueta-desconocida', data: { tag: 'pp', suggestion: 'p' } })
    expect(html('<imagen src="a.png">')).toMatchObject({ data: { suggestion: 'img' } })
    expect(html('<mi-componente></mi-componente>')).toBeNull()
  })
  it('detecta < sin > y huecos ___', () => {
    expect(html('<h1 Hola</h1>')).toMatchObject({ code: 'html-sin-mayor', data: { tag: 'h1' } })
    expect(html('<h1>___</h1>')).toMatchObject({ code: 'hueco', line: 1 })
  })
  it('marca cada etiqueta con sus líneas de inicio y fin', () => {
    const { instrumented } = analyzeHtml('<ul>\n  <li>a</li>\n</ul>\n<img src="x">')
    expect(instrumented).toBe('<ul data-tc="1-3">\n  <li data-tc="2-2">a</li>\n</ul>\n<img data-tc="4-4" src="x">')
  })
})

describe('analizador de CSS', () => {
  it('lee reglas, @media y declaraciones', () => {
    const { rules, error } = analyzeCss('/* hola */\nh1 { color: red; font-size: 20px }\n@media (max-width: 600px) {\n  .a { display: block; }\n}')
    expect(error).toBeNull()
    expect(rules.map((r) => [r.selector, r.media, r.decls.map((d) => `${d.prop}=${d.value}`)])).toEqual([
      ['h1', null, ['color=red', 'font-size=20px']],
      ['.a', '(max-width: 600px)', ['display=block']],
    ])
  })
  it('detecta punto y coma faltante en la línea correcta', () => {
    expect(css('body {\n  color: red\n  background: blue;\n}')).toMatchObject({ code: 'css-falta-punto-coma', line: 2, data: { prop: 'color' } })
  })
  it('detecta propiedades desconocidas y en español', () => {
    expect(css('p { colr: red; }')).toMatchObject({ code: 'css-propiedad-desconocida', data: { word: 'colr', suggestion: 'color' } })
    expect(css('p { fondo: red; }')).toMatchObject({ data: { suggestion: 'background' } })
    expect(css('p { --mi-color: red; -webkit-user-select: none; }')).toBeNull()
  })
  it('detecta valores en español, llaves y dos puntos', () => {
    expect(css('p { color: rojo; }')).toMatchObject({ code: 'css-valor-en-espanol', data: { word: 'rojo', suggestion: 'red' } })
    expect(css('p { font-family: "Rojo Sans"; }')).toBeNull()
    expect(css('h1 { color: red;\np { color: blue; }')).toMatchObject({ code: 'css-falta-llave', line: 1, data: { selector: 'h1' } })
    expect(css('p { color red; }')).toMatchObject({ code: 'css-falta-dos-puntos' })
    expect(css('p { color: red; } }')).toMatchObject({ code: 'css-llave-sobrante' })
    expect(css('body color: red;')).toMatchObject({ code: 'css-sin-llave' })
  })
  it('edita declaraciones conservando el resto del código', () => {
    const src = '.card {\n  padding: 4px;\n}\n'
    expect(setDeclaration(src, '.card', 'padding', '12px')).toBe('.card {\n  padding: 12px;\n}\n')
    expect(setDeclaration(src, '.card', 'margin', '8px')).toBe('.card {\n  padding: 4px;\n  margin: 8px;\n}\n')
    expect(setDeclaration('.a { color: red }', '.a', 'gap', '4px')).toBe('.a { color: red; gap: 4px; }')
    expect(setDeclaration('', '.b', 'display', 'flex')).toBe('.b {\n  display: flex;\n}\n')
    expect(getDeclaration('.a { gap: 1px; gap: 9px }', '.a', 'gap')).toBe('9px')
  })
})

describe('documento y protocolo del sandbox', () => {
  it('inserta el CSS dentro del head', () => {
    expect(composeDocument('<html><head></head><body></body></html>', 'p{}')).toContain('</style></head>')
    expect(composeDocument('<!DOCTYPE html><h1>x</h1>', 'p{}')).toMatch(/^<!DOCTYPE html><style/)
  })
  it('descarta mensajes sin token o con forma inválida', () => {
    expect(parseChildMessage({ type: 'ready' }, 'abc')).toBeNull()
    expect(parseChildMessage({ type: 'ready', token: 'x' }, 'abc')).toBeNull()
    expect(parseChildMessage({ type: 'hover', line: 'uno', node: null, token: 'abc' }, 'abc')).toBeNull()
    expect(parseChildMessage({ type: 'hover', line: 3, node: null, token: 'abc' }, 'abc')).toEqual({ type: 'hover', line: 3, node: null })
  })
})

describe('criterios web', () => {
  const page = '<header><h1>Mi página</h1></header><ul class="lista"><li>a</li><li>b</li></ul><img src="gato.png" alt="Un gato"><img src="x.png">'
  const style = '.lista { display: flex; gap: 8px; color: red; }\n@media (max-width: 600px) { .lista { flex-direction: column; } }'
  const checks: CriterionCheck[] = [
    { kind: 'dom-count', selector: 'li', min: 2 },
    { kind: 'dom-text', selector: 'h1', includes: 'página' },
    { kind: 'dom-attr', selector: 'img', attr: 'alt' },
    { kind: 'style', selector: '.lista', prop: 'display', equals: ['flex'] },
    { kind: 'style', selector: '.lista', prop: 'gap', minPx: 6 },
    { kind: 'css-rule', prop: 'flex-direction', value: 'column', inMedia: true },
  ]
  const queries = domQueries([{ id: 'x', label: 'x', checks }])
  const result: RunResult = { output: [], trace: [], error: null, frames: [], stage: null, dom: snapshotOf(composeDocument(page, style), queries) }
  const pass = (k: CriterionCheck) => checkPasses(k, { code: style, result })

  it('une las consultas por selector', () => {
    expect(queries.find((q) => q.selector === '.lista')).toEqual({ selector: '.lista', attrs: [], props: ['display', 'gap'] })
  })
  it('evalúa conteo, texto, estilos y reglas', () => {
    expect(checks.map(pass)).toEqual([true, true, false, true, true, true])
    expect(pass({ kind: 'dom-count', selector: 'li', min: 3 })).toBe(false)
    expect(pass({ kind: 'css-rule', prop: 'flex-direction', inMedia: false })).toBe(false)
  })
  it('ningún criterio de DOM pasa si el código tiene errores', () => {
    const broken = { ...result, error: { code: 'html-sin-cerrar', line: 1, raw: '', data: {} } }
    expect(checkPasses({ kind: 'dom-count', selector: 'li' }, { code: '', result: broken })).toBe(false)
  })
})
