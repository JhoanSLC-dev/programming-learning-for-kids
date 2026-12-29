import { afterEach, describe, expect, it } from 'vitest'
import { classifyJsError, protectLoops, topLevelNames, withInspection } from '@/core/engines/sandbox'
import type { RunResult } from '@/core/engines'
import { jsPage, jsdomInspector } from './helpers/web'

const page = (body: string): string => `<!doctype html><html><head><title>t</title></head><body>${body}</body></html>`
const empty: RunResult = { output: [], trace: [], error: null, frames: [], stage: null }

describe('runtime de JavaScript (dentro del documento del alumno)', () => {
  afterEach(() => localStorage.clear())

  it('ejecuta app.js, captura console.log y lee la memoria vigilada', async () => {
    const js = 'let frutas = ["pera", "uva"]\nconst total = frutas.length\nconsole.log("Hay", total, frutas)\ndocument.querySelector("#t").textContent = "listo"'
    const p = await jsPage(page('<p id="t"></p>'), { js, storage: {}, watch: topLevelNames(js) })
    const run = p.run()
    expect(run.console.map((l) => l.text)).toEqual(['Hay 2 ["pera","uva"]'])
    expect(run.state).toEqual({ frutas: ['pera', 'uva'], total: 2 })
    expect(p.doc.querySelector('#t')!.textContent).toBe('listo')
    p.close()
  })

  it('localStorage es virtual: arranca con lo dado, se informa y nunca toca el de la plataforma', async () => {
    localStorage.setItem('taller-secreto', 'no tocar')
    const js = 'console.log(localStorage.getItem("taller-secreto"))\nconsole.log(localStorage.getItem("previo"))\nlocalStorage.setItem("items", JSON.stringify([1, 2]))'
    const p = await jsPage(page(''), { js, storage: { previo: 'hola' }, watch: [] })
    const run = p.run()
    expect(run.console.map((l) => l.text)).toEqual(['null', 'hola'])
    expect(run.storage).toEqual({ previo: 'hola', items: '[1,2]' })
    expect(localStorage.getItem('items')).toBeNull()
    expect(localStorage.getItem('taller-secreto')).toBe('no tocar')
    p.close()
  })

  it('captura errores sin atrapar y los clasifica para el Traductor Humano', async () => {
    const p = await jsPage(page(''), { js: 'let a = 1\ndocument.querySelector("#nada").textContent = "x"', storage: {}, watch: [] })
    const [e] = p.run().errors
    expect(e).toBeDefined()
    expect(classifyJsError(e!.name, e!.message, e!.line).code).toBe('js-null')
    p.close()
  })

  it('los manejadores de eventos actualizan la memoria y alert pasa a la consola', async () => {
    const js = 'let clics = 0\ndocument.querySelector("#b").addEventListener("click", () => { clics++; alert("¡hola!") })'
    const p = await jsPage(page('<button id="b">+</button>'), { js, storage: {}, watch: ['clics'] })
    expect(await p.act({ do: 'click', selector: '#b' })).toBe(true)
    expect(await p.act({ do: 'click', selector: '#falta' })).toBe(false)
    const run = p.run()
    expect(run.state.clics).toBe(1)
    expect(run.console.at(-1)?.text).toBe('Aviso: ¡hola!')
    p.close()
  })

  it('el envío de un formulario llega como evento submit al código del alumno', async () => {
    const js = 'let nombres = []\ndocument.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); nombres.push(document.querySelector("#n").value) })'
    const p = await jsPage(page('<form><input id="n"><button type="submit">Ok</button></form>'), { js, storage: {}, watch: ['nombres'] })
    await p.act({ do: 'type', selector: '#n', text: 'Luna' })
    await p.act({ do: 'click', selector: 'button' })
    expect(p.run().state.nombres).toEqual(['Luna'])
    p.close()
  })

  it('un bucle infinito se detiene con un error traducible', async () => {
    const js = protectLoops('let i = 0\nwhile (i < 10) {\n  console.log(i)\n}')
    expect(js.split('\n')).toHaveLength(4)
    const p = await jsPage(page(''), { js: 'let i = 0\nwhile (true) { i = 1 }', storage: {}, watch: [] })
    const [e] = p.run().errors
    expect(classifyJsError(e!.name, e!.message, e!.line).code).toBe('js-bucle-infinito')
    p.close()
  })

  it.each([
    ['while sin llaves', 'let i = 0\nwhile (i < 10) i = 0'],
    ['for sin llaves', 'for (let i = 0; i < 10; i) i = 0'],
    ['for sin condición', 'for (;;) { }'],
    ['do … while', 'let i = 0\ndo i = 0; while (i < 10)'],
  ])('%s: también se detiene', async (_, code) => {
    const p = await jsPage(page(''), { js: code, storage: {}, watch: [] })
    const [e] = p.run().errors
    expect(classifyJsError(e!.name, e!.message, e!.line).code).toBe('js-bucle-infinito')
    p.close()
  })

  it('la guarda no cambia lo que hacen los ciclos normales', async () => {
    const js = 'let s = []\nfor (let i = 0; i < 3; i++) s.push("a;" + i)\nfor (const x of [7]) s.push(x)\nlet n = 2\nwhile (n) n--\ndo { n++ } while (n < 4)\ns.push(n)'
    const p = await jsPage(page(''), { js, storage: {}, watch: ['s'] })
    expect(p.run().errors).toEqual([])
    expect(p.run().state.s).toEqual(['a;0', 'a;1', 'a;2', 7, 4])
    p.close()
  })

  it('los escenarios juegan clics y recargas conservando el localStorage', async () => {
    const js = 'let n = Number(localStorage.getItem("n") || 0)\ndocument.querySelector("#v").textContent = n\ndocument.querySelector("#b").addEventListener("click", () => { n++; localStorage.setItem("n", n) })'
    const html = page('<button id="b">+</button><p id="v"></p>')
    const ins = await jsdomInspector(html, {
      queries: [{ selector: '#v', attrs: [], props: [] }],
      js: { code: js, storage: {}, watch: ['n'], scenarios: [{ key: 'recarga', steps: [{ do: 'click', selector: '#b' }, { do: 'click', selector: '#b' }, { do: 'reload' }], queries: [{ selector: '#v', attrs: [], props: [] }] }] },
    })
    expect(ins.dom['#v']?.[0]?.text).toBe('0')
    expect(ins.js?.scenarios.recarga?.dom['#v']?.[0]?.text).toBe('2')
    const r = withInspection(empty, ins)
    expect(r.error).toBeNull()
    expect(r.js?.scenarios.recarga?.js?.run.storage).toEqual({ n: '2' })
  })

  it('un escenario sin su elemento informa qué falta', async () => {
    const ins = await jsdomInspector(page(''), { queries: [], js: { code: '', storage: {}, watch: [], scenarios: [{ key: 'x', steps: [{ do: 'click', selector: '#agregar' }], queries: [] }] } })
    const r = withInspection(empty, ins)
    expect(r.error).toBeNull()
    expect(r.js?.scenarios.x?.error?.code).toBe('js-falta-elemento')
  })
})

describe('herramientas estáticas de JS', () => {
  it('topLevelNames solo ve el primer nivel', () => {
    expect(topLevelNames('let a = 1, b = 2\nconst c = "let x = 3"\nfunction f() { let y = 1 }\n// let z\nvar d')).toEqual(['a', 'b', 'c', 'd'])
  })
  it('classifyJsError entiende mensajes de Chrome y Firefox', () => {
    expect(classifyJsError('ReferenceError', 'nombre is not defined', 3)).toMatchObject({ code: 'js-referencia', line: 3, data: { word: 'nombre', where: 'En la línea 3' } })
    expect(classifyJsError('TypeError', "Cannot read properties of null (reading 'textContent')", 2).data.word).toBe('textContent')
    expect(classifyJsError('TypeError', 'document.querySelector(...) is null', 2).code).toBe('js-null')
    expect(classifyJsError('TypeError', 'Assignment to constant variable.', 1).code).toBe('js-constante')
    expect(classifyJsError('TypeError', 'lista.forEach is not a function', 1).data.word).toBe('lista.forEach')
    expect(classifyJsError('SyntaxError', '"undefined" is not valid JSON', 4).code).toBe('js-json')
    expect(classifyJsError('SyntaxError', "Unexpected token '{'", 2).code).toBe('js-sintaxis')
    expect(classifyJsError('Error', 'algo', null).data.where).toBe('En tu código')
  })
})
