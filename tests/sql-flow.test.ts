import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { STAGE_6 } from '@/data/stages/stage-6-db'
import { setSqlInspector } from '@/core/engines/sql'
import { useProgressStore } from '@/stores/progress'
import { useWorkspaceStore } from '@/stores/workspace'
import { nodeSqlInspector } from './helpers/sql'
import { SQL_SOLUTIONS } from './fixtures/stage-6-solutions'

const find = (id: string) => STAGE_6.lessons.find((l) => l.id === id)!

beforeAll(() => setSqlInspector(nodeSqlInspector))

describe('lecciones de SQL en el taller', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('al abrir carga las tablas; Ejecutar revisa, marca criterios y respeta la predicción', async () => {
    const ws = useWorkspaceStore()
    const progress = useProgressStore()
    const l = find('q-tabla')
    ws.open(l)
    await vi.waitFor(() => expect(ws.sqlBase?.map((t) => t.name)).toEqual(['mascotas', 'juguetes']))
    await ws.checkSql()
    expect(ws.lastResult).toBeNull() // falta predecir
    progress.predict(l, 'todas')
    await ws.checkSql()
    expect(ws.sqlRun?.statements[0]?.rows).toHaveLength(7)
    expect(progress.view(l).criteriaMet).toEqual(['limpio'])

    ws.code = SQL_SOLUTIONS['q-tabla']!
    expect(ws.sqlRun).toBeNull() // editar descarta el resultado viejo
    await ws.checkSql()
    expect(progress.view(l).criteriaMet).toEqual(l.criteria.map((c) => c.id))
  })

  it('un error llega traducido y con su línea', async () => {
    const ws = useWorkspaceStore()
    ws.open(find('q-rescate-filtro'))
    await ws.checkSql()
    expect(ws.humanError).toMatchObject({ line: 1, title: 'No existe la tabla «mascota»' })
    ws.code = ws.code.replace('FROM mascota ', 'FROM mascotas ')
    await ws.checkSql()
    expect(ws.humanError).toMatchObject({ line: 1, title: 'No existe la columna «gato»' })
  })
})
