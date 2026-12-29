import { describe, expect, it } from 'vitest'
import { createBackup, parseBackup, BACKUP_VERSION } from '@/core/storage/backup'
import { defaultPreferences } from '@/core/storage/preferences'
import { defaultProject, emptyWorkspace } from '@/core/curriculum/state-schema'

const data = () => ({
  preferences: { ...defaultPreferences(), stars: 12 },
  progress: {
    lessons: {
      'p1-hola': { baseDone: true, criteriaMet: ['corre'], challengesDone: [], primm: { step: 'done' as const, predictionId: 'texto' }, completedAt: new Date().toISOString() },
    },
  },
  workspace: { ...emptyWorkspace(), drafts: { 'p1-hola': { level: 'modificar' as const, codes: { modificar: 'Algoritmo A' } } } },
  project: defaultProject(),
  profile: { name: 'Sol', avatar: 'gato' },
  creations: { items: [{ id: 'c1', kind: 'pseint' as const, title: 'Mi juego', files: { main: 'Algoritmo A' }, updatedAt: new Date().toISOString() }] },
})

describe('respaldo JSON', () => {
  it('ida y vuelta conserva todo el estado', () => {
    const d = data()
    const result = parseBackup(JSON.stringify(createBackup(d)))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.backup.schemaVersion).toBe(BACKUP_VERSION)
      expect(result.backup.progress).toEqual(d.progress)
      expect(result.backup.workspace).toEqual(d.workspace)
      expect(result.backup.preferences.stars).toBe(12)
    }
  })

  it('migra un respaldo v1 (Fase 0, solo preferencias)', () => {
    const v1 = { app: 'taller-codigo', schemaVersion: 1, exportedAt: new Date().toISOString(), preferences: defaultPreferences() }
    const result = parseBackup(JSON.stringify(v1))
    expect(result.ok && result.backup.progress).toEqual({ lessons: {} })
  })

  it('migra un respaldo v2 (Fase 3): el proyecto recibe su localStorage vacío', () => {
    const project = { template: 'tienda', name: 'Mi tienda', files: { 'index.html': '<h1>x</h1>' }, updatedAt: new Date().toISOString() }
    const v2 = { ...createBackup(data()), schemaVersion: 2, project }
    const result = parseBackup(JSON.stringify(v2))
    expect(result.ok && result.backup.project).toEqual({ ...project, storage: {} })
  })

  it('migra un respaldo v4: recibe perfil vacío y sin creaciones, y conserva lo demás', () => {
    const d = data()
    const { profile: _p, creations: _c, ...rest } = createBackup(d)
    const result = parseBackup(JSON.stringify({ ...rest, schemaVersion: 4 }))
    expect(result.ok && { p: result.backup.profile, c: result.backup.creations, g: result.backup.progress }).toEqual({ p: null, c: { items: [] }, g: d.progress })
  })

  it('perfil y creaciones viajan en el respaldo', () => {
    const d = data()
    const result = parseBackup(JSON.stringify(createBackup(d)))
    expect(result.ok && { profile: result.backup.profile, creations: result.backup.creations }).toEqual({ profile: d.profile, creations: d.creations })
  })

  it('el localStorage del proyecto viaja en el respaldo', () => {
    const d = data()
    d.project = { ...d.project, storage: { catalogo: '[{"nombre":"Luna"}]' } }
    const result = parseBackup(JSON.stringify(createBackup(d)))
    expect(result.ok && result.backup.project.storage).toEqual({ catalogo: '[{"nombre":"Luna"}]' })
  })

  it('rechaza JSON roto con mensaje en español', () => {
    const result = parseBackup('{no es json')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toMatch(/JSON válido/)
  })

  it('rechaza progreso con forma incorrecta', () => {
    const bad = { ...createBackup(data()), progress: { lessons: { x: { baseDone: 'sí' } } } }
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false)
  })
})

describe('migración de ids de lección (currículo reordenado)', () => {
  it('v3 → v4 lleva el progreso de las lecciones partidas a su nuevo id', async () => {
    const { migrateBackup } = await import('@/core/storage/backup')
    const lp = { baseDone: true, criteriaMet: ['limpio'], challengesDone: [], primm: { step: 'done', predictionId: null }, completedAt: null }
    const v3 = {
      app: 'taller-codigo', schemaVersion: 3, exportedAt: new Date().toISOString(),
      progress: { lessons: { 'h-enlaces-imagenes': lp, 'h-formularios': lp, 'p1-hola': lp } },
      workspace: { drafts: { 'h-formularios': { level: 'modificar', codes: { modificar: '<form></form>' } } }, lastLessonId: 'h-enlaces-imagenes' },
    }
    const v4 = migrateBackup(v3) as { schemaVersion: number; progress: { lessons: Record<string, unknown> }; workspace: { drafts: Record<string, unknown>; lastLessonId: string } }
    expect(v4.schemaVersion).toBe(5)
    expect(Object.keys(v4.progress.lessons).sort()).toEqual(['h-enlaces', 'h-form-campos', 'p1-hola'])
    expect(Object.keys(v4.workspace.drafts)).toEqual(['h-form-campos'])
    expect(v4.workspace.lastLessonId).toBe('h-enlaces')
  })

  it('la migración es idempotente y no pisa progreso nuevo', async () => {
    const { migrateProgressIds } = await import('@/core/curriculum/lesson-ids')
    const lp = (done: boolean) => ({ baseDone: done, criteriaMet: [], challengesDone: [], primm: { step: 'done' as const, predictionId: null }, completedAt: null })
    const p = { lessons: { 'h-enlaces-imagenes': lp(false), 'h-enlaces': lp(true) } }
    const once = migrateProgressIds(p)
    expect(once.lessons['h-enlaces']?.baseDone).toBe(true)
    expect(migrateProgressIds(once)).toEqual(once)
  })
})
