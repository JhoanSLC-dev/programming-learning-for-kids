import { describe, expect, it } from 'vitest'
import { STAGES } from '@/data/stages'
import type { Lesson, Stage } from '@/core/curriculum/schema'
import { SOLUTIONS } from './fixtures/stage-1-solutions'
import { WEB_SOLUTIONS } from './fixtures/stage-2-3-solutions'
import { JS_SOLUTIONS } from './fixtures/stage-4-solutions'
import { SERVER_SOLUTIONS } from './fixtures/stage-5-solutions'
import { SQL_SOLUTIONS } from './fixtures/stage-6-solutions'
import { FULLSTACK_SOLUTIONS } from './fixtures/stage-7-solutions'

/**
 * Regla pedagógica: nunca usar un concepto en código antes de la lección que lo enseña.
 * Cada concepto = patrón + lección que lo presenta. Se revisan los códigos iniciales,
 * los ejemplos y comparaciones de las tarjetas y las soluciones de referencia (sin textos ni comentarios).
 */
type Intro = [pattern: RegExp, lessonId: string]

const PSEINT: Intro[] = [
  [/Escribir[^\n]*,/, 'p1-comas'],
  [/<-|\bDefinir\b/, 'p1-cajas'],
  [/\bComo\s+(Entero|Real)\b/, 'p1-numeros'],
  [/\w\s*[*/]\s*\w|\w\s+[+-]\s+\w/, 'p1-cuentas'],
  [/\bLeer\b/, 'p1-leer'],
  [/\bMOD\b/, 'p1-calculadora'],
  [/\bLogico\b|<>|>=|<=|>|<(?!-)/, 'p1-comparar'],
  [/^\s*Si\b/m, 'p1-par-impar'],
  [/^\s*SiNo\b/m, 'p1-sino'],
  [/\sY\s/, 'p1-logicos'],
  [/\sO\s|\bNO\b/, 'p1-o-no'],
  [/\bMientras\b/, 'p1-mientras'],
  [/\bPara\b/, 'p1-para'],
  [/\bAvanzar\b|\bGirar/, 'p1-robot'],
  [/\bSubProceso\b/, 'p1-subproceso'],
  [/SubProceso\s+\w+\s*<-/, 'p1-funciones'],
]
const HTML: Intro[] = [
  [/<a\b/, 'h-enlaces'],
  [/<img\b/, 'h-imagenes'],
  [/<section\b/, 'h-anidacion'],
  [/<(header|main|footer|nav)\b/, 'h-semantica'],
  [/<(form|input|label)\b/, 'h-form-campos'],
  [/<(textarea|select)\b/, 'h-form-botones'],
]
const CSS: Intro[] = [
  [/\.[a-z][\w-]*\s*\{|#[a-z][\w-]*\s*\{/, 'c-clases'],
  [/background-color/, 'c-color-letra'],
  [/font-size|text-align|font-family/, 'c-letras'],
  [/\bpadding\b|\bborder\b/, 'c-caja'],
  [/\bmargin\b/, 'c-margenes'],
  [/\bwidth\b|\bheight\b|box-sizing/, 'c-anchos'],
  [/display:\s*flex|flex-direction/, 'c-flex-activar'],
  [/justify-content/, 'c-flex-principal'],
  [/align-items|\bgap\b/, 'c-flex-cruzado'],
  [/flex-wrap/, 'c-flex-wrap'],
  [/\brem\b|\d%|\bflex:/, 'c-unidades'],
  [/@media/, 'c-responsivo'],
]
const JS: Intro[] = [
  [/\blet\b|\bconst\b/, 'j-variables'],
  [/`|%/, 'j-operadores'],
  [/\bif\s*\(|===/, 'j-if'],
  [/\bfunction\b/, 'j-funciones'],
  [/\[|\.push\(|\.length\b/, 'j-arreglos'],
  [/\.forEach\(/, 'j-ciclos'],
  [/\w+\s*:\s*[^/\s]/, 'j-objetos'],
  [/querySelector|textContent/, 'j-dom-texto'],
  [/classList/, 'j-classlist'],
  [/addEventListener/, 'j-eventos'],
  [/\.value\b|preventDefault/, 'j-formularios'],
  [/createElement|\.append\(|innerHTML/, 'j-listas'],
  [/\.filter\(/, 'j-filtros'],
  [/\.splice\(/, 'j-eliminar'],
  [/\bJSON\./, 'j-json'],
  [/localStorage/, 'j-localstorage'],
]
const SERVER: Intro[] = [
  [/res\.json\(/, 's-json'],
  [/req\.params|Number\(/, 's-params'],
  [/\.find\(/, 's-buscar'],
  [/\.status\(/, 's-codigos'],
  [/app\.post|req\.body|express\.json/, 's-post'],
  [/app\.put/, 's-put'],
  [/app\.delete|!==/, 's-delete'],
]

const SQL: Intro[] = [
  [/SELECT\s+(?!\*|COUNT)\w/i, 'q-columnas'],
  [/\bWHERE\b|[<>]/i, 'q-where'],
  [/''/, 'q-where-texto'],
  [/ORDER\s+BY|\bDESC\b/i, 'q-order'],
  [/COUNT\s*\(/i, 'q-count'],
  [/INSERT\s+INTO|\bVALUES\b/i, 'q-insert'],
  [/\bUPDATE\b|\bSET\b/i, 'q-update'],
  [/\bDELETE\b/i, 'q-delete'],
  [/CREATE\s+TABLE|PRIMARY\s+KEY|\bINTEGER\b|\bTEXT\b/i, 'q-create'],
  [/\bJOIN\b|[a-z]\.[a-z]/i, 'q-join'],
]

const FULLSTACK: Intro[] = [
  [/\bDatabase\b|\.all\(/, 'fs-conectar'],
  [/\)\.get\(/, 'fs-una-fila'],
  [/\.run\(|lastInsertRowid/, 'fs-guardar'],
  [/\bawait\b|\basync\b|\bfetch\(/, 'fs-fetch'],
  [/\bmethod:|\bheaders:/, 'fs-enviar'],
  [/!req\.body/, 'fs-validar'],
  [/\.ok\b/, 'fs-mostrar-error'],
]

/** Quita textos y comentarios para que "<a" dentro de un texto no cuente como etiqueta. */
const strip = (code: string, lang: 'pseint' | 'html' | 'css' | 'js' | 'sql'): string => {
  if (lang === 'sql') return code.replace(/--[^\n]*/g, '').replace(/'[^'\n]*'/g, "''")
  if (lang === 'html') return code.replace(/<!--[\s\S]*?-->/g, '').replace(/>[^<]*</g, '><')
  const noComments = lang === 'css' ? code.replace(/\/\*[\s\S]*?\*\//g, '') : code.replace(/\/\/[^\n]*/g, '')
  return lang === 'js' ? noComments.replace(/`[^`]*`/g, '``').replace(/"[^"\n]*"|'[^'\n]*'/g, '""') : noComments.replace(/"[^"\n]*"/g, '""')
}

function codesOf(l: Lesson): string[] {
  const starters = Object.values(l.scaffolding.starters).map((c) => c.replace(/___/g, ''))
  const examples = (l.conceptCards ?? []).flatMap((c) => [c.example?.code, c.comparison?.wrongCode, c.comparison?.rightCode].filter((x): x is string => !!x))
  const solution = SOLUTIONS[l.id] ?? WEB_SOLUTIONS[l.id] ?? JS_SOLUTIONS[l.id] ?? SERVER_SOLUTIONS[l.id] ?? SQL_SOLUTIONS[l.id] ?? FULLSTACK_SOLUTIONS[l.id]
  return [...starters, ...examples, ...(solution ? [solution] : [])]
}

function check(stage: Stage, intros: Intro[], lang: (l: Lesson) => 'pseint' | 'html' | 'css' | 'js' | 'sql'): string[] {
  const order = new Map(stage.lessons.map((l, i) => [l.id, i]))
  const problems: string[] = []
  for (const [, intro] of intros) expect(order.has(intro), `${intro} no existe`).toBe(true)
  stage.lessons.forEach((l, i) => {
    for (const code of codesOf(l))
      for (const [pattern, intro] of intros)
        if (i < order.get(intro)! && pattern.test(strip(code, lang(l)))) problems.push(`${l.id} usa ${pattern} antes de ${intro}`)
  })
  return problems
}

const [s1, s2, s3, s4, s5, s6, s7] = STAGES as [Stage, Stage, Stage, Stage, Stage, Stage, Stage]

describe('1 concepto nuevo por lección: nada se usa antes de enseñarse', () => {
  it('Etapa 1 · PSeInt', () => expect(check(s1, PSEINT, () => 'pseint')).toEqual([]))
  it('Etapa 2 · HTML', () => expect(check(s2, HTML, () => 'html')).toEqual([]))
  it('Etapa 3 · CSS', () => expect(check(s3, CSS, () => 'css')).toEqual([]))
  it('Etapa 4 · JavaScript', () => expect(check(s4, JS, () => 'js')).toEqual([]))
  it('Etapa 5 · Node.js y HTTP', () => expect(check(s5, SERVER, () => 'js')).toEqual([]))
  it('Etapa 6 · Bases de datos', () => expect(check(s6, SQL, () => 'sql')).toEqual([]))
  it('Etapa 7 · Full-Stack', () => expect(check(s7, FULLSTACK, () => 'js')).toEqual([]))
})

describe('estructura de las etapas construidas', () => {
  it.each([s1, s2, s3, s4, s5, s6, s7].map((s) => [s.tech, s] as const))('%s: bloques, tarjetas y práctica extra en cada bloque', (_, stage) => {
    expect(stage.modules?.length ?? 0).toBeGreaterThanOrEqual(4)
    for (const m of stage.modules!) {
      const kinds = m.lessonIds.map((id) => stage.lessons.find((l) => l.id === id)!.kind)
      expect(kinds, m.id).toContain('extra')
    }
    for (const l of stage.lessons) expect(l.conceptCards?.length ?? 0, l.id).toBeGreaterThanOrEqual(1)
  })
})
