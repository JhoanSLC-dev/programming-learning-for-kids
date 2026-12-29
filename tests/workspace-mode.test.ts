import { describe, expect, it } from 'vitest'
import { canBypassStage, showsMemory, workspaceMode } from '@/core/curriculum/workspace-mode'
import { STAGES } from '@/data/stages'
import { SOLUTIONS } from './fixtures/stage-1-solutions'

const base = { hasPredict: true, step: 'predict', guidePending: false, bypass: false }

describe('modo del taller', () => {
  it('Adivina y Aprende primero van en escenario centrado', () => {
    expect(workspaceMode(base)).toBe('stage')
    expect(workspaceMode({ ...base, hasPredict: false, step: 'done', guidePending: true })).toBe('stage')
  })
  it('Pruébalo, Cámbialo y Tu turno van en 2 columnas', () => {
    for (const step of ['run', 'investigate', 'modify', 'make', 'done']) expect(workspaceMode({ ...base, step })).toBe('split')
  })
  it('"Ir directo al editor" pasa a 2 columnas y solo se ofrece con la lección lograda o en Modo tutor', () => {
    expect(workspaceMode({ ...base, bypass: true })).toBe('split')
    expect(canBypassStage(false, false)).toBe(false)
    expect(canBypassStage(true, false)).toBe(true)
    expect(canBypassStage(false, true)).toBe(true)
  })
})

describe('Cajas de memoria condicionales', () => {
  const s1 = STAGES[0]!
  const starter = (id: string): string => Object.values(s1.lessons.find((l) => l.id === id)!.scaffolding.starters)[0]!

  it('no aparecen en Primeras palabras (solo Escribir)', () => {
    for (const id of ['p1-hola', 'p1-lineas', 'p1-comas']) {
      expect(showsMemory(starter(id), null), id).toBe(false)
      expect(showsMemory(SOLUTIONS[id]!, null), id).toBe(false)
    }
  })
  it('un "<-" o "Definir" dentro de un texto no cuenta', () => {
    expect(showsMemory('Escribir "Definir <- cajas"', null)).toBe(false)
  })
  it('aparecen desde Tu primera caja de texto, al escribir Definir o si la ejecución creó variables', () => {
    expect(showsMemory(starter('p1-cajas'), null)).toBe(true)
    expect(showsMemory('Definir x Como Cadena', null)).toBe(true)
    expect(showsMemory('', [{ name: 'Principal', vars: [{ name: 'x', type: 'Cadena', declared: true, value: '"a"' }] }])).toBe(true)
  })
})
