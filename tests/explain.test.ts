import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { STAGES } from '@/data/stages'
import type { Lesson } from '@/core/curriculum/schema'
import { describeSelector } from '@/core/curriculum/explain'
import { setInspector } from '@/core/engines/sandbox'
import { setServerInspector } from '@/core/engines/http-sim'
import { setSqlInspector } from '@/core/engines/sql'
import { useProgressStore } from '@/stores/progress'
import { usePreferencesStore } from '@/stores/preferences'
import { useWorkspaceStore } from '@/stores/workspace'
import { jsdomInspector } from './helpers/web'
import { nodeServerInspector } from './helpers/http'
import { nodeSqlInspector } from './helpers/sql'
import { SOLUTIONS } from './fixtures/stage-1-solutions'

beforeAll(() => {
  setInspector(jsdomInspector)
  setServerInspector(nodeServerInspector)
  setSqlInspector(nodeSqlInspector)
})
beforeEach(() => {
  setActivePinia(createPinia())
  usePreferencesStore().prefs.runSpeed = 'instantaneo'
})

/** Abre la lección ya en «Cámbialo», escribe el código y lo revisa como en el taller. */
async function check(lesson: Lesson, code?: string) {
  const ws = useWorkspaceStore()
  const progress = useProgressStore()
  if (lesson.web?.project || lesson.http?.project) ws.chooseProject('catalogo', 'Mi Catálogo')
  progress.state.lessons[lesson.id] = { baseDone: false, criteriaMet: [], challengesDone: [], primm: { step: lesson.primm ? 'modify' : 'done', predictionId: null }, completedAt: null }
  ws.open(lesson)
  if (code !== undefined) ws.code = code
  if (lesson.engine === 'web') await ws.checkWeb()
  else if (lesson.engine === 'http') await ws.checkHttp()
  else if (lesson.engine === 'sql') await ws.checkSql()
  else {
    ws.play()
    for (let i = 0; i < 12 && ws.exec?.status === 'waiting-input'; i++) ws.submitInput('5')
  }
  return ws
}
const lesson = (id: string): Lesson => STAGES.flatMap((s) => s.lessons).find((l) => l.id === id)!

describe('por qué falta un objetivo', () => {
  // Las páginas con servidor (web.server) usan un Worker real: se prueban en e2e.
  const all = STAGES.flatMap((s) => s.lessons).filter((l) => !l.web?.server)
  it.each(all.map((l) => [l.id, l] as const))('%s: cada objetivo sin lograr trae su explicación, sin restos técnicos', async (_, l) => {
    const ws = await check(l)
    const met = useProgressStore().view(l).criteriaMet
    if (ws.lastResult?.error) return expect(ws.feedback).toEqual({})
    for (const c of l.criteria.filter((x) => !met.includes(x.id))) {
      const why = ws.feedback[c.id]
      expect(why, c.id).toBeTruthy()
      expect(why).not.toMatch(/undefined|\[object|\\\\|\\s|\\b/)
      if (process.env.DUMP) process.stdout.write(`@@ ${l.id} · ${c.label}\n@@    → ${why}\n`)
    }
  })

  it('dice con qué respuestas probó y qué apareció', async () => {
    const ws = await check(lesson('p1-leer'), ['Algoritmo P', 'Definir nombre Como Cadena', 'Escribir "¿Cómo te llamas?"', 'Leer nombre', 'Leer comida', 'Escribir "Bienvenida, ", nombre', 'FinAlgoritmo'].join('\n'))
    expect(ws.feedback['dos-datos']).toBe('Probé respondiendo «Ana» y «pizza». Esperaba ver «pizza», pero apareció «¿Cómo te llamas? / Bienvenida, Ana».')
  })

  it('editar el código borra las explicaciones viejas', async () => {
    const ws = await check(lesson('p1-hola'))
    expect(ws.feedback.cambiado).toContain('sigue mostrando lo mismo')
    ws.code = 'otra cosa'
    expect(ws.feedback).toEqual({})
  })

  it('ofrece ayuda tras dos revisiones sin avanzar y deja de contar al avanzar', async () => {
    const l = lesson('p1-hola')
    const ws = await check(l)
    ws.play()
    ws.play()
    expect(ws.stuckRuns).toBeGreaterThanOrEqual(2)
    ws.code = SOLUTIONS['p1-hola']!
    ws.play()
    expect(ws.stuckRuns).toBe(0)
    expect(useProgressStore().state.activity?.['p1-hola']).toMatchObject({ runs: 4, errors: 0 })
  })

  it('describe selectores en palabras', () => {
    expect(describeSelector('h2')).toBe('<h2>')
    expect(describeSelector('ul > li')).toBe('<li> dentro de <ul>')
    expect(describeSelector('p strong')).toBe('<strong> dentro de <p>')
  })
})
