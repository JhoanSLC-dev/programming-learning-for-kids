import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { STAGE_5 } from '@/data/stages/stage-5-node'
import { setServerInspector } from '@/core/engines/http-sim'
import { useProgressStore } from '@/stores/progress'
import { useWorkspaceStore } from '@/stores/workspace'
import { nodeServerInspector } from './helpers/http'
import { SERVER_SOLUTIONS } from './fixtures/stage-5-solutions'

const find = (id: string) => STAGE_5.lessons.find((l) => l.id === id)!
const hola = find('s-hola')
const rescate = find('s-rescate-ruta')

beforeAll(() => setServerInspector(nodeServerInspector))

describe('lecciones de servidor en el taller', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('Ejecutar revisa el servidor, marca criterios y respeta la predicción', async () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    ws.open(hola)
    await ws.checkHttp()
    expect(ws.lastResult).toBeNull() // falta predecir
    progress.predict(hola, 'texto')
    await ws.checkHttp()
    expect(progress.view(hola).criteriaMet).toEqual(['limpio', 'escucha'])
    expect(progress.view(hola).primm.step).toBe('investigate')
    expect(ws.exec?.output.map((o) => o.text)).toContain('Servidor encendido en el puerto 3000')

    ws.code = SERVER_SOLUTIONS['s-hola']!
    await ws.checkHttp()
    expect(progress.view(hola).criteriaMet).toEqual(hola.criteria.map((c) => c.id))
  })

  it('un error de arranque llega traducido y con su línea; editar lo limpia', async () => {
    const ws = useWorkspaceStore()
    ws.open(rescate)
    await ws.checkHttp()
    expect(ws.humanError).toMatchObject({ line: 9, title: 'La ruta debe empezar con /' })
    ws.code = ws.code.replace('app.get("tareas"', 'app.get("/tareas"')
    expect(ws.humanError).toBeNull()
    await ws.checkHttp()
    // segundo error: req.param (sin s), con el mensaje propio de la misión
    expect(ws.humanError).toMatchObject({ line: 14, title: 'Eso vale undefined' })
  })
})
