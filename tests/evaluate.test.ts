import { describe, expect, it } from 'vitest'
import { checkPasses, evaluateCriteria } from '@/core/curriculum/evaluate'
import type { RunResult } from '@/core/engines'

const ok = (...lines: string[]): RunResult => ({ output: lines.map((text, i) => ({ text, line: i + 2 })), trace: [], error: null, frames: [], stage: null })
const failed: RunResult = { output: [], trace: [], error: { code: 'gap', line: 2, raw: '', data: {} }, frames: [], stage: null }
const input = (result: RunResult, code = 'Algoritmo A\nEscribir "a"\nFinAlgoritmo') => ({ code, result })

describe('evaluador de criterios', () => {
  it('runs-clean', () => {
    expect(checkPasses({ kind: 'runs-clean' }, input(ok('a')))).toBe(true)
    expect(checkPasses({ kind: 'runs-clean' }, input(failed))).toBe(false)
  })
  it('output-equals / not-equals ignoran espacios en los extremos', () => {
    expect(checkPasses({ kind: 'output-equals', lines: ['Hola'] }, input(ok(' Hola ')))).toBe(true)
    expect(checkPasses({ kind: 'output-not-equals', lines: ['Hola'] }, input(ok('Hola')))).toBe(false)
    expect(checkPasses({ kind: 'output-not-equals', lines: ['Hola'] }, input(ok('Ana')))).toBe(true)
    expect(checkPasses({ kind: 'output-not-equals', lines: ['Hola'] }, input(ok()))).toBe(false)
  })
  it('output-includes y output-min-lines', () => {
    expect(checkPasses({ kind: 'output-includes', text: 'PIZZA' }, input(ok('me gusta la pizza')))).toBe(true)
    expect(checkPasses({ kind: 'output-min-lines', count: 2 }, input(ok('a')))).toBe(false)
  })
  it('code-matches con mínimo y code-not-matches', () => {
    const code = 'Escribir "a"\nescribir "b"'
    expect(checkPasses({ kind: 'code-matches', pattern: '^\\s*Escribir', min: 2 }, input(ok(), code))).toBe(true)
    expect(checkPasses({ kind: 'code-matches', pattern: '^\\s*Escribir', min: 3 }, input(ok(), code))).toBe(false)
    expect(checkPasses({ kind: 'code-not-matches', pattern: '___' }, input(ok(), code))).toBe(true)
  })
  it('un criterio pasa solo si pasan todas sus comprobaciones', () => {
    const criteria = [
      { id: 'a', label: 'a', checks: [{ kind: 'runs-clean' as const }, { kind: 'output-min-lines' as const, count: 2 }] },
      { id: 'b', label: 'b', checks: [{ kind: 'runs-clean' as const }] },
    ]
    expect(evaluateCriteria(criteria, input(ok('x')))).toEqual(['b'])
  })
})

describe('io-case y stage-goal', () => {
  const run = (out: string[]): RunResult => ({ output: out.map((text) => ({ text, line: 1 })), trace: [], error: null, frames: [], stage: null })
  it('io-case revisa includes/excludes ignorando ecos, mayúsculas y espacios', () => {
    const r: RunResult = { ...run(['Hola,   SOL']), output: [{ text: '> intruso', line: 1, echo: true }, { text: 'Hola,   SOL', line: 1 }] }
    const base = { code: '', result: r, runWith: () => r }
    expect(checkPasses({ kind: 'io-case', inputs: ['Sol'], includes: ['hola, sol'] }, base)).toBe(true)
    expect(checkPasses({ kind: 'io-case', inputs: ['Sol'], excludes: ['intruso'] }, base)).toBe(true)
    expect(checkPasses({ kind: 'io-case', inputs: ['Sol'], includes: ['adiós'] }, base)).toBe(false)
  })
  it('io-case falla sin runWith', () => {
    expect(checkPasses({ kind: 'io-case', inputs: [], includes: ['x'] }, { code: '', result: run(['x']) })).toBe(false)
  })
  it('stage-goal exige llegar a la meta', () => {
    const stage = { cols: 2, rows: 1, x: 1, y: 0, dir: 'E' as const, goal: { x: 1, y: 0 }, walls: [], path: [], crashed: false, reachedGoal: true }
    expect(checkPasses({ kind: 'stage-goal' }, { code: '', result: { ...run([]), stage } })).toBe(true)
    expect(checkPasses({ kind: 'stage-goal' }, { code: '', result: run([]) })).toBe(false)
  })
})
