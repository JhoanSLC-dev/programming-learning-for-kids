import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { STAGES } from '@/data/stages'
import { usePreferencesStore } from '@/stores/preferences'
import { useProgressStore } from '@/stores/progress'
import { useWorkspaceStore } from '@/stores/workspace'
import { SOLUTIONS } from './fixtures/stage-1-solutions'

const lessons = STAGES[0]!.lessons
const hola = lessons[0]!
const boss = lessons.at(-1)!
const leer = lessons.find((l) => l.id === 'p1-leer')!
const prog = (...body: string[]): string => ['Algoritmo Saludo', ...body, 'FinAlgoritmo'].join('\n')

describe('ciclo pedagógico completo', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    usePreferencesStore().prefs.runSpeed = 'instantaneo'
  })

  it('PRIMM: predecir → ejecutar → investigar → modificar → crear → estrellas', () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    const prefs = usePreferencesStore()
    ws.open(hola)

    // Predecir bloquea la ejecución
    expect(ws.run()).toBeNull()
    expect(progress.view(hola).primm.step).toBe('predict')
    progress.predict(hola, 'linea')
    expect(progress.view(hola).primm.step).toBe('run')

    // Ejecutar el código original → Investigar
    ws.run()
    expect(ws.lastResult?.output[0]?.text).toBe('¡Hola, taller!')
    expect(progress.view(hola).primm.step).toBe('investigate')
    expect(progress.view(hola).criteriaMet).toEqual(['corre'])

    progress.finishInvestigate(hola)
    expect(progress.view(hola).primm.step).toBe('modify')

    // Modificar
    ws.code = prog('    Escribir "Hola, soy Ana"')
    ws.run()
    expect(progress.view(hola).primm.step).toBe('make')
    expect(progress.view(hola).baseDone).toBe(false)

    // Crear → objetivo base logrado, +5 estrellas una sola vez
    ws.code = prog('    Escribir "Hola, soy Ana"', '    Escribir "Me gusta la pizza"')
    const events = ws.run()
    expect(events?.baseCompleted).toBe(true)
    expect(progress.view(hola).baseDone).toBe(true)
    expect(prefs.prefs.stars).toBe(5)
    ws.run()
    expect(prefs.prefs.stars).toBe(5)
  })

  it('los retos opcionales dan estrellas una sola vez', () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    ws.open(hola)
    progress.predict(hola, 'texto')
    ws.code = prog('Escribir "********"\nEscribir "Hola"\nEscribir "amigos"\nEscribir "********"')
    const events = ws.run()
    expect(events?.challengesCompleted).toEqual(['marco'])
    expect(usePreferencesStore().prefs.stars).toBe(3)
    expect(ws.run()?.challengesCompleted).toEqual([])
  })

  it('los criterios logrados no se pierden si luego hay un error', () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    ws.open(hola)
    progress.predict(hola, 'texto')
    ws.run()
    ws.code = prog('Escribir "roto')
    ws.run()
    expect(progress.view(hola).criteriaMet).toContain('corre')
  })

  it('Capa 2 de la Lupa: tras 2 intentos fallidos o a pedido; nunca en el Jefe', () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    ws.open(hola)
    progress.predict(hola, 'texto')
    ws.code = prog('Escribir "hola')
    ws.run()
    expect(ws.humanError?.title).toBe('Comillas sin cerrar')
    expect(ws.showLayer2).toBe(false)
    ws.run()
    expect(ws.showLayer2).toBe(true)
    ws.code = prog('Escribir "hola"')
    ws.run()
    expect(ws.humanError).toBeNull()
    expect(ws.failedRuns).toBe(0)

    ws.open(boss)
    ws.code = 'Escribir "hola'
    ws.run()
    ws.run()
    ws.hintRequested = true
    expect(ws.showLayer2).toBe(false)
  })

  it('cambiar de nivel de andamiaje conserva el código de cada nivel', () => {
    const ws = useWorkspaceStore()
    ws.open(hola)
    expect(ws.level).toBe('modificar')
    ws.code = 'mi versión'
    ws.level = 'completar'
    expect(ws.code).toContain('___')
    ws.level = 'construir'
    expect(ws.code).toBe('')
    ws.level = 'modificar'
    expect(ws.code).toBe('mi versión')
    expect(ws.availableLevels).toEqual(['completar', 'modificar', 'construir'])
  })

  it('Resetear vuelve al código inicial del nivel', () => {
    const ws = useWorkspaceStore()
    ws.open(hola)
    ws.code = 'otra cosa'
    ws.resetCode()
    expect(ws.code).toBe(hola.scaffolding.starters.modificar)
  })

  it('saltar la predicción solo se permite si la lección ya se completó', () => {
    const progress = useProgressStore()
    expect(progress.skipPredict(hola)).toBeNull()
    progress.state.lessons[hola.id]!.baseDone = true
    progress.skipPredict(hola)
    expect(progress.view(hola).primm.step).not.toBe('predict')
  })

  it('el Jefe se completa sin PRIMM', () => {
    const ws = useWorkspaceStore()
    ws.open(boss)
    ws.code = SOLUTIONS[boss.id]!
    ws.play()
    for (const x of ['2', '4', '5']) ws.submitInput(x)
    expect(ws.exec?.status).toBe('done')
    expect(ws.lastEvents?.baseCompleted).toBe(true)
    expect(usePreferencesStore().prefs.stars).toBe(10)
  })
})

describe('ejecución paso a paso en el taller', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    usePreferencesStore().prefs.runSpeed = 'normal'
  })

  it('Paso a paso avanza una línea y muestra variables; Reiniciar descarta la ejecución', () => {
    const ws = useWorkspaceStore()
    useProgressStore().predict(hola, 'texto')
    ws.open(hola)
    ws.code = prog('x <- 1', 'Escribir x')
    ws.stepOnce()
    expect(ws.exec).toMatchObject({ status: 'paused', line: 1 })
    ws.stepOnce()
    ws.stepOnce()
    expect(ws.exec?.line).toBe(3)
    expect(ws.exec?.frames[0]?.vars[0]).toMatchObject({ name: 'x', value: '1' })
    ws.restart()
    expect(ws.exec).toBeNull()
  })

  it('Leer espera en la consola y la respuesta continúa el programa', () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    progress.predict(leer, 'espera')
    ws.open(leer)
    usePreferencesStore().prefs.runSpeed = 'instantaneo'
    ws.play()
    expect(ws.exec?.status).toBe('waiting-input')
    expect(ws.exec?.inputRequest?.name).toBe('nombre')
    ws.submitInput('Sol')
    expect(ws.exec?.status).toBe('done')
    expect(ws.exec?.output.map((o) => o.text)).toEqual(['¿Cómo te llamas?', '> Sol', '¡Hola, Sol!'])
    expect(progress.view(leer).criteriaMet).toContain('corre')
  })

  it('editar el código detiene la ejecución en curso', () => {
    const ws = useWorkspaceStore()
    useProgressStore().predict(hola, 'texto')
    ws.open(hola)
    ws.stepOnce()
    expect(ws.exec?.status).toBe('paused')
    ws.code = prog('Escribir "otro"')
    ws.stepOnce()
    expect(ws.exec?.line).toBe(1)
  })

  it('la compuerta Predecir bloquea también Paso a paso', () => {
    const ws = useWorkspaceStore()
    ws.open(hola)
    ws.stepOnce()
    expect(ws.exec).toBeNull()
  })
})
