import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { translateError } from '@/core/errors/translate'
import { ERROR_CATALOG } from '@/core/errors/catalog'
import { runPseint } from '@/core/engines/pseint'

/** Todos los códigos que el motor puede lanzar, leídos del código fuente. */
function engineCodes(): string[] {
  const codes = new Set<string>()
  const files = ['src/core/engines/pseint', 'src/core/engines/sandbox', 'src/core/engines/http-sim', 'src/core/engines/sql'].flatMap((dir) => readdirSync(dir).map((f) => join(dir, f)))
  for (const f of files) {
    const src = readFileSync(f, 'utf8')
    for (const m of src.matchAll(/(?:fail|PseintError|report|err)\(\s*'([a-z-]+)'/g)) codes.add(m[1]!)
    for (const m of src.matchAll(/code: '([a-z-]+)'/g)) codes.add(m[1]!)
    for (const m of src.matchAll(/'([a-z]+(?:-[a-z]+)+)' : '([a-z]+(?:-[a-z]+)+)'/g)) [m[1]!, m[2]!].forEach((c) => codes.add(c))
  }
  return [...codes]
}

describe('traductor humano de errores', () => {
  it('cada código del motor tiene su regla en el catálogo', () => {
    const known = new Set(ERROR_CATALOG.map((r) => r.code))
    const missing = engineCodes().filter((c) => !known.has(c))
    expect(missing).toEqual([])
  })

  it('códigos únicos en el catálogo', () => {
    const codes = ERROR_CATALOG.map((r) => r.code)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('rellena línea y datos sin dejar marcadores', () => {
    const err = runPseint('Algoritmo A\nEscrbir "x"\nFinAlgoritmo').error!
    const human = translateError(err)
    expect(human.line).toBe(2)
    expect(human.explanation).toContain('Escribir')
    expect(JSON.stringify(human)).not.toMatch(/\{\w+\}/)
  })

  it('ningún mensaje de errores reales deja marcadores sin rellenar', () => {
    const samples = [
      'Algoritmo A\nx <- 1 / 0\nFinAlgoritmo',
      'Algoritmo A\nDefinir n Como Entero\nn <- "a"\nFinAlgoritmo',
      'Algoritmo A\nMientras 1 > 0 Hacer\nFinMientras\nFinAlgoritmo',
      'Algoritmo A\nSi 1 Entonces\nFinSi\nFinAlgoritmo',
      'Algoritmo A\nx <- "a" + 1\nFinAlgoritmo',
    ]
    for (const s of samples) {
      const h = translateError(runPseint(s).error!)
      expect(JSON.stringify(h), s).not.toMatch(/\{\w+\}/)
    }
  })

  it('la lección puede sobrescribir una regla', () => {
    const err = runPseint('Algoritmo A\nEscribir ___\nFinAlgoritmo').error!
    expect(translateError(err, [{ code: 'hueco', title: 'Propio', explanation: 'e', expected: 'x', hint: 'h' }]).title).toBe('Propio')
  })

  it('un código desconocido usa un mensaje llano, nunca el crudo', () => {
    const human = translateError({ code: 'zzz', line: 3, raw: 'TypeError: boom', data: {} })
    expect(human.title).not.toContain('TypeError')
  })
})
