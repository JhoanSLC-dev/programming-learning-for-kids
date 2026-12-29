import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { buildLiveSrcdoc } from '@/core/engines/sandbox/bootstrap'
import { parseChildMessage } from '@/core/engines/sandbox/protocol'
import { setInspector, withRuntime } from '@/core/engines/sandbox'
import { STAGE_4 } from '@/data/stages/stage-4-js'
import { useProgressStore } from '@/stores/progress'
import { useProjectStore } from '@/stores/project'
import { useWorkspaceStore } from '@/stores/workspace'
import { jsPage, jsdomInspector } from './helpers/web'
import { JS_SOLUTIONS, PROJECT_JS_HTML } from './fixtures/stage-4-solutions'

const T = 'token-de-prueba'
const find = (id: string) => STAGE_4.lessons.find((l) => l.id === id)!

describe('protocolo del sandbox con JavaScript', () => {
  it('acepta consola, errores, memoria y localStorage solo con el token correcto', () => {
    const msgs = [
      { type: 'console', line: { level: 'log', text: 'hola', line: 2 } },
      { type: 'jserror', error: { name: 'TypeError', message: 'x is null', line: 3 } },
      { type: 'state', data: { lista: [1, 'dos', { tres: true }, null] } },
      { type: 'storage', data: { catalogo: '[]' } },
      { type: 'loaded' },
      { type: 'acted', id: 4, ok: true },
    ]
    for (const m of msgs) {
      expect(parseChildMessage({ ...m, token: T }, T), m.type).not.toBeNull()
      expect(parseChildMessage({ ...m, token: 'otro' }, T), m.type).toBeNull()
      expect(parseChildMessage(m, T), m.type).toBeNull()
    }
  })

  it('descarta mensajes con forma inválida o demasiado grandes', () => {
    expect(parseChildMessage({ type: 'console', line: { level: 'grito', text: 'x', line: null }, token: T }, T)).toBeNull()
    expect(parseChildMessage({ type: 'console', line: { level: 'log', text: 'x'.repeat(501), line: null }, token: T }, T)).toBeNull()
    expect(parseChildMessage({ type: 'state', data: { f: () => 1 }, token: T }, T)).toBeNull()
    expect(parseChildMessage({ type: 'storage', data: { k: 5 }, token: T }, T)).toBeNull()
    expect(parseChildMessage({ type: 'jserror', error: { name: 'E' }, token: T }, T)).toBeNull()
  })

  it('el documento con JS lleva la CSP antes que cualquier script del alumno', () => {
    const doc = buildLiveSrcdoc(T, '<!doctype html><html><head><script>robar()</script></head><body></body></html>', { js: '', storage: {}, watch: [] })
    const csp = doc.indexOf('Content-Security-Policy')
    expect(csp).toBeGreaterThan(0)
    expect(csp).toBeLessThan(doc.indexOf('robar()'))
    expect(doc).toContain("default-src 'none'")
  })

  it('el código del alumno no puede cerrar la etiqueta del runtime', async () => {
    const js = 'console.log("</script><p id=x>inyectado</p>")'
    expect(withRuntime('<body></body>', { js, storage: {}, watch: [] })).not.toContain('</script><p')
    const p = await jsPage('<body></body>', { js, storage: {}, watch: [] })
    expect(p.doc.querySelector('#x')).toBeNull()
    expect(p.run().console[0]?.text).toBe('</script><p id=x>inyectado</p>')
    p.close()
  })
})

describe('aislamiento del localStorage del alumno', () => {
  beforeAll(() => setInspector(jsdomInspector))
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('las lecciones sueltas tienen memoria propia; el proyecto, la suya (persistida)', () => {
    const ws = useWorkspaceStore()
    const project = useProjectStore()
    ws.open(find('j-localstorage'))
    ws.saveStorage({ visitas: '3' })
    expect(ws.jsStorage).toEqual({ visitas: '3' })
    ws.open(find('j-json'))
    expect(ws.jsStorage).toEqual({})
    project.choose('catalogo', 'Mi Catálogo')
    ws.open(find('j-jefe-catalogo'))
    ws.saveStorage({ catalogo: '[]' })
    expect(project.state.storage).toEqual({ catalogo: '[]' })
    ws.open(find('j-localstorage'))
    expect(ws.jsStorage).toEqual({ visitas: '3' })
    // nada de esto llega al localStorage real de la plataforma
    expect(localStorage.getItem('visitas')).toBeNull()
    expect(localStorage.getItem('catalogo')).toBeNull()
  })

  it('el proyecto edita sus tres archivos y agrega la zona del catálogo una sola vez', () => {
    const ws = useWorkspaceStore()
    const project = useProjectStore()
    project.choose('refugio', 'Refugio Luna')
    project.write('index.html', '<!DOCTYPE html>\n<html><body><main><h1>Refugio Luna</h1></main></body></html>')
    ws.open(find('j-proyecto-catalogo'))
    expect(ws.editorFiles.map((f) => [f.name, f.editable])).toEqual([['index.html', true], ['app.js', true]])
    expect(ws.code).toContain('let items')
    expect(ws.hasCatalogZone).toBe(false)
    ws.addCatalogZone()
    ws.addCatalogZone()
    expect(project.file('index.html')!.match(/id="lista-items"/g)).toHaveLength(1)
    expect(project.file('index.html')).toContain('Mis criaturas')
    ws.activeFile = 'html'
    ws.editorCode = ws.editorCode.replace('Refugio Luna</h1>', 'Refugio Sol</h1>')
    expect(project.file('index.html')).toContain('Refugio Sol')
  })

  it('en una lección suelta el HTML es de solo lectura', () => {
    const ws = useWorkspaceStore()
    ws.open(find('j-eventos'))
    expect(ws.editorFiles.map((f) => [f.name, f.editable])).toEqual([['index.html', false], ['app.js', true]])
    const before = ws.webParts!.html
    ws.activeFile = 'html'
    ws.editorCode = 'cambiado'
    expect(ws.webParts!.html).toBe(before)
  })

  it('Revisar ejecuta app.js, juega los escenarios y registra el progreso', async () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    const project = useProjectStore()
    project.choose('catalogo', 'Mi Catálogo de Favoritos')
    project.write('index.html', PROJECT_JS_HTML)
    const boss = find('j-jefe-catalogo')
    ws.open(boss)
    ws.code = JS_SOLUTIONS['j-jefe-catalogo']!
    await ws.checkWeb()
    expect(ws.exec?.error).toBeNull()
    expect(progress.view(boss).baseDone).toBe(true)
    // la revisión no toca la memoria del proyecto (arranca siempre desde la inicial)
    expect(project.state.storage).toEqual({})
  })

  it('un error de JS llega traducido al editor', async () => {
    const ws = useWorkspaceStore()
    const lesson = find('j-debug-album')
    ws.open(lesson)
    await ws.checkWeb()
    expect(ws.humanError?.title).toBe('Buscaste algo que no está')
    expect(ws.humanError?.raw).toMatch(/null/)
  })
})
