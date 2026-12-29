import { describe, expect, it } from 'vitest'
import { STAGES } from '@/data/stages'
import { runEngine } from '@/core/engines'
import type { ConceptCard, Lesson, Stage } from '@/core/curriculum/schema'
import { CARDS_1 } from '@/data/stages/cards/stage-1'
import { CARDS_2 } from '@/data/stages/cards/stage-2'
import { CARDS_3 } from '@/data/stages/cards/stage-3'
import { CARDS_4 } from '@/data/stages/cards/stage-4'
import { CARDS_5 } from '@/data/stages/cards/stage-5'
import { CARDS_6 } from '@/data/stages/cards/stage-6'
import { CARDS_7 } from '@/data/stages/cards/stage-7'
import { SOLUTIONS } from './fixtures/stage-1-solutions'
import { WEB_SOLUTIONS } from './fixtures/stage-2-3-solutions'
import { JS_SOLUTIONS } from './fixtures/stage-4-solutions'
import { SERVER_SOLUTIONS } from './fixtures/stage-5-solutions'
import { SQL_SOLUTIONS } from './fixtures/stage-6-solutions'
import { FULLSTACK_SOLUTIONS } from './fixtures/stage-7-solutions'
import { loadSql } from './helpers/sql'
import { inspectSqlWith } from '@/core/engines/sql'
import { jsPage, nodePageServer } from './helpers/web'
import { bootServer, serverDb } from './helpers/http'
import { CLUB_DB, CLUB_SERVER } from '@/data/stages/stage-7-fullstack'
import type { JsValue } from '@/core/engines/sandbox'

/**
 * Estándar de "Aprende primero" (wiki/lesson-schema.md):
 * concepto = 3–4 tarjetas con anatomía, resultado real y error común; práctica/rescate/extra = 2–3;
 * Jefe = 1 tarjeta de resumen; rescates sin regalar la línea corregida; cero adelantos.
 */
const built = STAGES.filter((s) => s.lessons.length) as Stage[]
const cardsOf = (l: Lesson): ConceptCard[] => l.conceptCards ?? []
const solutionOf = (id: string): string | undefined => SOLUTIONS[id] ?? WEB_SOLUTIONS[id] ?? JS_SOLUTIONS[id] ?? SERVER_SOLUTIONS[id] ?? SQL_SOLUTIONS[id] ?? FULLSTACK_SOLUTIONS[id]

describe('cantidad y forma de las tarjetas', () => {
  it.each(built.map((s) => [s.tech, s] as const))('%s', (_, stage) => {
    for (const l of stage.lessons) {
      const n = cardsOf(l).length
      if (l.kind === 'boss') expect(n, l.id).toBe(1)
      else if (l.kind === 'concept') expect(n, l.id).toBeGreaterThanOrEqual(3)
      else expect(n, l.id).toBeGreaterThanOrEqual(2)
      expect(n, l.id).toBeLessThanOrEqual(4)
    }
  })

  it.each(built.map((s) => [s.tech, s] as const))('%s: cada concepto se explica a fondo', (_, stage) => {
    for (const l of stage.lessons.filter((x) => x.kind === 'concept')) {
      const cards = cardsOf(l)
      expect(cards.some((c) => c.syntaxParts), `${l.id}: pieza por pieza`).toBe(true)
      expect(cards.some((c) => c.exampleOutput), `${l.id}: así se ve en pantalla`).toBe(true)
      expect(cards.some((c) => c.comparison), `${l.id}: cuidado vs así sí`).toBe(true)
    }
  })

  it('«Saber más» va siempre al final y deja al menos dos tarjetas principales con ejemplo', () => {
    for (const l of built.flatMap((s) => s.lessons).filter((x) => cardsOf(x).some((c) => c.more))) {
      const cards = cardsOf(l)
      const main = cards.filter((c) => !c.more)
      expect(cards.slice(0, main.length), l.id).toEqual(main)
      expect(main.length, l.id).toBeGreaterThanOrEqual(2)
      expect(main.some((c) => c.exampleOutput), l.id).toBe(true)
    }
  })

  it('el Jefe solo resume: sin ejemplo ni comparación', () => {
    for (const s of built)
      for (const l of s.lessons.filter((x) => x.kind === 'boss')) {
        const [card] = cardsOf(l)
        expect(card?.example, l.id).toBeUndefined()
        expect(card?.comparison, l.id).toBeUndefined()
      }
  })

  it('Tu primer mensaje: 4 tarjetas cortas en orden', () => {
    expect(CARDS_1['p1-hola']!.map((c) => c.title)).toEqual(['¿Qué es Escribir?', 'El secreto de las comillas', 'Una orden por línea', 'El marco del programa'])
    expect(CARDS_1['p1-hola']!.map((c) => c.visual)).not.toContain('comillas')
  })

  it('cada archivo de tarjetas corresponde a lecciones reales', () => {
    const files = [CARDS_1, CARDS_2, CARDS_3, CARDS_4, CARDS_5, CARDS_6, CARDS_7]
    built.forEach((s, i) => expect(Object.keys(files[i]!).sort(), s.id).toEqual(s.lessons.map((l) => l.id).sort()))
  })
})

describe('misiones de rescate: enseñan a buscar, no regalan la línea', () => {
  it.each(built.map((s) => [s.tech, s] as const))('%s', (_, stage) => {
    for (const l of stage.lessons.filter((x) => x.kind === 'debug')) {
      const starter = new Set(l.scaffolding.starters[l.scaffolding.default]!.split('\n').map((x) => x.trim()))
      const fixed = (solutionOf(l.id) ?? '').split('\n').map((x) => x.trim()).filter((x) => x.length > 3 && !starter.has(x))
      for (const c of cardsOf(l)) {
        const shown = [c.comparison?.rightCode, c.example?.code].filter(Boolean).join('\n').split('\n').map((x) => x.trim())
        for (const line of fixed) expect(shown, `${l.id}: «${line}»`).not.toContain(line)
      }
    }
  })
})

const wrap = (code: string): string => (/^\s*(Algoritmo|SubProceso)\b/m.test(code) ? code : `Algoritmo Ejemplo\n${code}\nFinAlgoritmo`)
const outcome = (code: string, inputs: string[] = []): string => {
  const r = runEngine('pseint', wrap(code), { inputs, robot: null })
  return r.error ? `error:${r.error.code}` : r.output.map((o) => o.text).join('\n')
}

describe('Etapa 1: lo que dicen las tarjetas es lo que pasa', () => {
  const s1 = built[0]!
  it('"Así se ve en pantalla" es la salida real del ejemplo', () => {
    for (const l of s1.lessons)
      for (const c of cardsOf(l)) {
        if (!c.exampleOutput || !c.example) continue
        const r = runEngine('pseint', wrap(c.example.code), { inputs: c.exampleOutput.inputs ?? [], robot: null })
        expect(r.error, `${l.id}: ${c.title}`).toBeNull()
        if (c.exampleOutput.mode === 'boxes') {
          const vars = new Map(r.frames.flatMap((f) => f.vars).map((v) => [v.name, v.value ?? '']))
          for (const line of c.exampleOutput.lines ?? []) {
            const [name, value] = line.split(' = ')
            expect(vars.get(name!), `${l.id}: ${c.title} (${name})`).toBe(value)
          }
        } else expect(r.output.map((o) => o.text), `${l.id}: ${c.title}`).toEqual(c.exampleOutput.lines)
      }
  })

  it('en "Cuidado" pasa algo distinto que en "Así sí"', () => {
    for (const l of s1.lessons)
      for (const c of cardsOf(l)) {
        if (!c.comparison) continue
        const right = outcome(c.comparison.rightCode)
        if (right.startsWith('error:')) continue // fragmento suelto (sin sus cajas): se muestra, no se ejecuta
        expect(outcome(c.comparison.wrongCode), `${l.id}: ${c.title}`).not.toBe(right)
      }
  })

  // Palabras de bloques futuros: no aparecen en ningún texto de las tarjetas antes de su lección.
  const FUTURE: [RegExp, string][] = [
    [/\bcajas?\b|\bvariables?\b|\bCadena\b/i, 'p1-cajas'],
    [/\bEntero\b|\bReal\b/, 'p1-numeros'],
    [/\bLeer\b/, 'p1-leer'],
    [/\bMOD\b/, 'p1-calculadora'],
    [/\bLogico\b|VERDADERO|FALSO/, 'p1-comparar'],
    [/\bSiNo\b/, 'p1-sino'],
    [/\bMientras\b|\bciclos?\b/, 'p1-mientras'],
    [/\bSubProceso\b/, 'p1-subproceso'],
  ]
  it('cero adelantos en los textos de las tarjetas', () => {
    const order = new Map(s1.lessons.map((l, i) => [l.id, i]))
    const problems: string[] = []
    s1.lessons.forEach((l, i) => {
      const text = JSON.stringify(cardsOf(l))
      for (const [re, intro] of FUTURE) if (i < order.get(intro)! && re.test(text)) problems.push(`${l.id} menciona ${re} antes de ${intro}`)
    })
    expect(problems).toEqual([])
  })
})

describe('Etapas 2 y 3: los ejemplos de HTML y CSS no tienen errores', () => {
  const fileOf = (snippet: string): 'html' | 'css' => (snippet.trimStart().startsWith('<') ? 'html' : 'css')
  const lint = (snippet: string): string | null => runEngine('web', snippet, { web: { file: fileOf(snippet) } }).error?.code ?? null
  it.each([built[1]!, built[2]!].map((s) => [s.tech, s] as const))('%s', (_, stage) => {
    for (const l of stage.lessons)
      for (const c of cardsOf(l)) {
        const where = `${l.id}: ${c.title}`
        if (c.example) expect(lint(c.example.code), where).toBeNull()
        if (c.exampleOutput?.page) expect(lint(c.exampleOutput.page), `${where} (page)`).toBeNull()
        if (c.comparison) expect(lint(c.comparison.rightCode), `${where} (así sí)`).toBeNull()
      }
  })
})

describe('Etapa 4: la Consola y la Memoria de las tarjetas son las reales', () => {
  it('ejemplos que no tocan la página', async () => {
    for (const l of built[3]!.lessons)
      for (const c of cardsOf(l)) {
        const o = c.exampleOutput
        if (!o || !c.example || (o.mode && o.mode !== 'console' && o.mode !== 'boxes') || /document|addEventListener|formulario|campo\b|boton|lista\b/.test(c.example.code)) continue
        const names = o.mode === 'boxes' ? o.lines!.map((x) => x.split(' = ')[0]!) : []
        const page = await jsPage('<!DOCTYPE html><html><body></body></html>', { js: c.example.code, storage: {}, watch: names })
        const run = page.run()
        page.close()
        const where = `${l.id}: ${c.title}`
        expect(run.errors, where).toEqual([])
        if (o.mode === 'boxes') for (const line of o.lines!) expect(`${line.split(' = ')[0]} = ${JSON.stringify(run.state[line.split(' = ')[0]!])}`, where).toBe(line)
        else expect(run.console.map((x) => x.text), where).toEqual(o.lines)
      }
  })
})

describe('Etapa 5: las respuestas de las tarjetas son las del servidor', () => {
  const HEAD = 'const express = require("express")\nconst app = express()\napp.use(express.json())\n'
  const LINE = /^(GET|POST|PUT|DELETE) (\S+)(?: (\{.*?\}))? → (\d{3}) ?(.*)$/
  it('cada petición de ejemplo', () => {
    for (const l of built[4]!.lessons)
      for (const c of cardsOf(l)) {
        if (!c.exampleOutput || !c.example) continue
        const src = /require\("express"\)/.test(c.example.code) ? c.example.code : HEAD + c.example.code
        const api = bootServer(/app\.listen/.test(src) ? src : `${src}\napp.listen(3000)`)
        expect(api.info.error, `${l.id}: ${c.title}`).toBeNull()
        for (const line of c.exampleOutput.lines ?? []) {
          const m = LINE.exec(line)
          expect(m, `${l.id}: formato de «${line}»`).not.toBeNull()
          const [, method, path, body, status, text] = m!
          const ex = api.handle({ method: method as 'GET', path: path!, ...(body ? { body: JSON.parse(body) as JsValue } : {}) })
          const got = ex.response ? `${ex.response.status} ${ex.response.kind === 'json' ? JSON.stringify(ex.response.body) : String(ex.response.body ?? '')}`.trimEnd() : 'sin respuesta'
          expect(got, `${l.id}: ${line}`).toBe(`${status} ${text}`.trimEnd())
        }
      }
  })
})

describe('Etapa 7: las respuestas y la Consola de las tarjetas son las reales', () => {
  const HEAD = 'const express = require("express")\nconst Database = require("better-sqlite3")\nconst db = new Database("club.db")\nconst app = express()\napp.use(express.json())\n'
  const LINE = /^(GET|POST|PUT|DELETE) (\S+)(?: (\{.*?\}))? → (\d{3}) ?(.*)$/
  it('servidor: cada petición, con un servidor nuevo sobre la base del club', async () => {
    const db = await serverDb(CLUB_DB)
    for (const l of built[6]!.lessons)
      for (const c of cardsOf(l)) {
        if (c.exampleOutput?.mode !== 'text' || !c.example) continue
        const api = bootServer(`${HEAD}${c.example.code}\napp.listen(3000)`, db)
        expect(api.info.error, `${l.id}: ${c.title}`).toBeNull()
        for (const line of c.exampleOutput.lines ?? []) {
          const [, method, path, body, status, text] = LINE.exec(line) ?? []
          expect(method, `${l.id}: formato de «${line}»`).toBeDefined()
          const ex = api.handle({ method: method as 'GET', path: path!, ...(body ? { body: JSON.parse(body) as JsValue } : {}) })
          const got = ex.response ? `${ex.response.status} ${JSON.stringify(ex.response.body)}` : 'sin respuesta'
          expect(got, `${l.id}: ${line}`).toBe(`${status} ${text}`)
        }
      }
  })
  it('página: la Consola del ejemplo hablando con el servidor del club', async () => {
    const start = await nodePageServer(CLUB_SERVER, CLUB_DB)
    for (const l of built[6]!.lessons)
      for (const c of cardsOf(l)) {
        if (c.exampleOutput?.mode !== 'console' || !c.example) continue
        const page = await jsPage('<!DOCTYPE html><html><body></body></html>', { js: c.example.code, storage: {}, watch: [] }, start())
        const run = page.run()
        page.close()
        expect(run.errors, `${l.id}: ${c.title}`).toEqual([])
        expect(run.console.map((x) => x.text), `${l.id}: ${c.title}`).toEqual(c.exampleOutput.lines)
      }
  })
})

describe('Etapa 6: las tablas de las tarjetas son las que devuelve la base', () => {
  const show = (c: string | number | null): string => (c === null ? 'vacío' : String(c))
  it('cada ejemplo con resultado y cada «así sí» corre sobre los datos de la lección', async () => {
    const SQL = await loadSql()
    const run = (setup: string, code: string) => inspectSqlWith(SQL, { setup, code, probes: [], references: [] })
    for (const l of built[5]!.lessons)
      for (const c of cardsOf(l)) {
        const where = `${l.id}: ${c.title}`
        if (c.comparison) expect(run(l.sql!.setup, c.comparison.rightCode).error, `${where} (así sí)`).toBeNull()
        if (c.comparison && /^\s*SELECT/i.test(c.comparison.wrongCode)) {
          const wrong = run(l.sql!.setup, c.comparison.wrongCode)
          const right = run(l.sql!.setup, c.comparison.rightCode)
          expect(JSON.stringify([wrong.error?.message, wrong.statements.map((x) => x.rows)]), `${where} (cuidado ≠ así sí)`).not.toBe(JSON.stringify([right.error?.message, right.statements.map((x) => x.rows)]))
        }
        if (!c.exampleOutput || !c.example) continue
        expect(c.exampleOutput.mode, where).toBe('table')
        const ins = run(l.sql!.setup, c.example.code)
        expect(ins.error, where).toBeNull()
        const last = ins.statements.filter((x) => x.kind === 'rows').at(-1)!
        expect([last.columns.join(' | '), ...last.rows.map((r) => r.map(show).join(' | '))], where).toEqual(c.exampleOutput.lines)
      }
  })
})
