import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { STAGE_2 } from '@/data/stages/stage-2-html'
import { STAGE_3 } from '@/data/stages/stage-3-css'
import { setInspector } from '@/core/engines/sandbox'
import { useProgressStore } from '@/stores/progress'
import { useProjectStore } from '@/stores/project'
import { useWorkspaceStore } from '@/stores/workspace'
import { jsdomInspector } from './helpers/web'
import { WEB_SOLUTIONS } from './fixtures/stage-2-3-solutions'

const find = (id: string) => [...STAGE_2.lessons, ...STAGE_3.lessons].find((l) => l.id === id)!
const portada = find('h-proyecto-portada')
const secciones = find('h-proyecto-secciones')
const colores = find('c-proyecto-colores')
const encabezados = find('h-encabezados')

beforeAll(() => setInspector(jsdomInspector))

describe('lecciones web en el taller', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('Revisar lee el DOM, marca criterios y respeta la predicción PRIMM', async () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    ws.open(encabezados)
    await ws.checkWeb()
    expect(ws.lastResult).toBeNull() // falta predecir
    progress.predict(encabezados, 'grande')
    await ws.checkWeb()
    expect(progress.view(encabezados).criteriaMet).toEqual(['limpio'])
    expect(progress.view(encabezados).primm.step).toBe('investigate')
  })

  it('un error de HTML llega traducido y con su línea', async () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    ws.open(encabezados)
    progress.predict(encabezados, 'grande')
    ws.code = '<h1>Hola</h1>\n<p>sin cerrar'
    await ws.checkWeb()
    expect(ws.humanError).toMatchObject({ line: 2, title: 'La etiqueta <p> no se cierra' })
    ws.code = '<h1>Hola</h1>'
    expect(ws.humanError).toBeNull() // editar limpia el aviso viejo
  })

  it('el proyecto en espiral se siembra con la plantilla y se conserva entre lecciones', async () => {
    const ws = useWorkspaceStore()
    const project = useProjectStore()
    ws.open(portada)
    expect(project.chosen).toBe(false)
    ws.chooseProject('refugio', 'Refugio Luna')
    expect(project.file('index.html')).toContain('<h1>Refugio Luna</h1>')
    expect(ws.canReset).toBe(false)

    ws.code = WEB_SOLUTIONS['h-proyecto-portada']!
    await ws.checkWeb()
    expect(useProgressStore().view(portada).baseDone).toBe(true)

    // La lección siguiente abre el MISMO archivo, sin sembrar de nuevo.
    ws.open(secciones)
    expect(ws.code).toBe(WEB_SOLUTIONS['h-proyecto-portada'])
    ws.code = WEB_SOLUTIONS['h-proyecto-secciones']!
    ws.open(encabezados)
    ws.open(secciones)
    expect(ws.code).toBe(WEB_SOLUTIONS['h-proyecto-secciones'])
  })

  it('en CSS del proyecto, la vista previa usa el index.html del alumno', () => {
    const ws = useWorkspaceStore()
    const project = useProjectStore()
    project.choose('catalogo', 'Mis cosas')
    project.write('index.html', '<h1>Mis cosas</h1>')
    ws.open(colores)
    expect(project.file('styles.css')).toContain('/* Estilos de Mis cosas */')
    ws.code = 'h1 { color: teal; }'
    expect(ws.previewDoc).toContain('<h1>Mis cosas</h1>')
    expect(ws.previewDoc).toContain('h1 { color: teal; }')
    expect(project.file('styles.css')).toBe('h1 { color: teal; }')
  })

  it('al editar HTML, la vista previa marca cada etiqueta con sus líneas (Rayos X)', () => {
    const ws = useWorkspaceStore()
    ws.open(encabezados)
    ws.code = '<h1>Hola</h1>\n<p>Texto</p>'
    expect(ws.previewDoc).toBe('<h1 data-tc="1-1">Hola</h1>\n<p data-tc="2-2">Texto</p>')
  })
})
