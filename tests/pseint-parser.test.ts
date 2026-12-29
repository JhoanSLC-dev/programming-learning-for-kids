import { describe, expect, it } from 'vitest'
import { lex } from '@/core/engines/pseint/lexer'
import { parse } from '@/core/engines/pseint/parser'
import { PseintError } from '@/core/engines/pseint/errors'

const code = (...body: string[]): string => ['Algoritmo Prueba', ...body, 'FinAlgoritmo'].join('\n')
function errorOf(source: string): { code: string; line: number | null; data: Record<string, string> } {
  try {
    parse(source)
  } catch (e) {
    if (e instanceof PseintError) return { code: e.code, line: e.line, data: e.data }
    throw e
  }
  throw new Error('se esperaba un error')
}

describe('lexer', () => {
  it('reconoce palabras clave sin importar mayúsculas ni tildes', () => {
    const kinds = lex('ESCRIBIR Lógico finsi').map((t) => `${t.kind}:${t.value}`)
    expect(kinds).toEqual(['kw:escribir', 'kw:logico', 'kw:finsi', 'eof:'])
  })
  it('une "Fin Si" en un solo token y convierte la flecha unicode', () => {
    expect(lex('Fin Si').map((t) => t.value)).toEqual(['finsi', ''])
    expect(lex('x ← 1').map((t) => t.value)).toEqual(['x', '<-', '1', ''])
  })
  it('ignora comentarios y cuenta líneas', () => {
    const t = lex('// hola\nEscribir "a" // fin')
    expect(t.filter((x) => x.kind === 'str')[0]).toMatchObject({ value: 'a', line: 2 })
  })
  it('normaliza comillas tipográficas', () => {
    expect(lex('“hola”')[0]).toMatchObject({ kind: 'str', value: 'hola' })
  })
})

describe('parser', () => {
  it('construye el AST de un programa completo', () => {
    const p = parse(`SubProceso r <- Doble(n)
  r <- n * 2
FinSubProceso
Algoritmo Demo
  Definir x Como Entero
  Leer x
  Si x > 0 Entonces
    Escribir Doble(x)
  SiNo
    Escribir "no"
  FinSi
  Mientras x > 0 Hacer
    x <- x - 1
  FinMientras
  Para i <- 1 Hasta 3 Con Paso 1 Hacer
    Escribir Sin Saltar i
  FinPara
FinAlgoritmo`)
    expect(p.name).toBe('Demo')
    expect(p.subs[0]).toMatchObject({ name: 'Doble', params: ['n'], returnVar: 'r' })
    expect(p.body.map((s) => s.kind)).toEqual(['define', 'read', 'if', 'while', 'for'])
  })

  it('respeta la precedencia de operadores', () => {
    const p = parse(code('x <- 1 + 2 * 3 ^ 2'))
    const s = p.body[0]!
    expect(s.kind === 'assign' && s.expr.kind === 'bin' && s.expr.op).toBe('+')
  })

  it('acepta "Proceso" y "Fin Algoritmo" como alias', () => {
    expect(parse('Proceso A\nEscribir 1\nFin Proceso').name).toBe('A')
  })

  it.each([
    ['hueco', code('Escribir ___'), 2],
    ['texto-sin-cerrar', code('Escribir "hola'), 2],
    ['falta-algoritmo', 'Escribir "x"', 1],
    ['falta-finalgoritmo', 'Algoritmo A\nEscribir 1', 1],
    ['falta-finsi', code('Si 1 > 0 Entonces', 'Escribir 1'), 2],
    ['falta-finmientras', code('Mientras 1 > 0 Hacer', 'Escribir 1'), 2],
    ['falta-finpara', code('Para i <- 1 Hasta 3 Hacer'), 2],
    ['falta-entonces', code('Si 1 > 0', 'FinSi'), 2],
    ['falta-hacer', code('Mientras 1 > 0', 'FinMientras'), 2],
    ['falta-hasta', code('Para i <- 1 3 Hacer', 'FinPara'), 2],
    ['asignacion-con-igual', code('x = 5'), 2],
    ['instruccion-desconocida-sugerencia', code('Escrbir "x"'), 2],
    ['falta-coma', code('Escribir "a" "b"'), 2],
    ['escribir-vacio', code('Escribir'), 2],
    ['tipo-desconocido', code('Definir x Como Numeros'), 2],
    ['falta-como', code('Definir x Entero'), 2],
    ['expresion-incompleta', code('x <- 1 +'), 2],
    ['parentesis-sin-cerrar', code('x <- (1 + 2'), 2],
    ['cierre-sin-apertura', code('FinSi'), 2],
    ['no-soportado', code('Repetir'), 2],
    ['codigo-fuera-del-algoritmo', 'Algoritmo A\nFinAlgoritmo\nEscribir 1', 3],
    ['sobra-texto', code('Leer x z'), 2],
    ['palabra-reservada', code('y <- 3'), 2],
  ])('detecta %s', (expected, source, line) => {
    const err = errorOf(source)
    expect(err.code).toBe(expected)
    expect(err.line).toBe(line)
  })

  it('sugiere la palabra correcta', () => {
    expect(errorOf(code('Escrbir "x"')).data.suggestion).toBe('Escribir')
    expect(errorOf(code('Mostar "x"')).data.suggestion).toBeTruthy()
  })

  it('el Si sin cerrar dentro de un Mientras señala la línea del Si', () => {
    expect(errorOf(code('Mientras 1 > 0 Hacer', 'Si 1 > 0 Entonces', 'FinMientras'))).toMatchObject({ code: 'falta-finsi', line: 3 })
  })
})
