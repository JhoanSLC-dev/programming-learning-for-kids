import { beforeEach, describe, expect, it } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { localStorageKV, memoryKV, openIndexedDB } from '@/core/storage/kv'
import { LEGACY_PREFS_KEY, DEFAULT_PREFERENCES } from '@/core/storage/preferences'
import { hydrateStores } from '@/stores'
import { connectTabs, flushPersistence, recovered, saveFailed } from '@/stores/persistence'
import { mergeProgress } from '@/core/curriculum/progress-merge'
import type { LessonProgress } from '@/core/curriculum/state-schema'
import { usePreferencesStore } from '@/stores/preferences'
import { useProgressStore } from '@/stores/progress'

describe('KVStore', () => {
  it('IndexedDB: guarda, lee y borra', async () => {
    const kv = await openIndexedDB(new IDBFactory())
    await kv.set('a', { x: [1, 2] })
    expect(await kv.get('a')).toEqual({ x: [1, 2] })
    await kv.delete('a')
    expect(await kv.get('a')).toBeUndefined()
  })

  it('localStorage como respaldo', async () => {
    localStorage.clear()
    const kv = localStorageKV(localStorage)
    await kv.set('b', 5)
    expect(await kv.get('b')).toBe(5)
  })
})

describe('persistencia de stores', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('lo guardado sobrevive a una recarga', async () => {
    const kv = memoryKV()
    await hydrateStores(kv)
    usePreferencesStore().addStars(7)
    await nextTick()
    await flushPersistence()

    setActivePinia(createPinia())
    await hydrateStores(kv)
    expect(usePreferencesStore().prefs.stars).toBe(7)
  })

  it('datos corruptos vuelven a los valores por defecto', async () => {
    const kv = memoryKV()
    await kv.set('progress', { lessons: 'roto' })
    await hydrateStores(kv)
    expect(useProgressStore().state).toEqual({ lessons: {} })
  })

  const lp = (over: Partial<LessonProgress> = {}): LessonProgress => ({ baseDone: true, criteriaMet: ['corre'], challengesDone: [], primm: { step: 'done', predictionId: null }, completedAt: null, ...over })

  it('una lección dañada no borra las demás: se rescata lo sano, se avisa y queda copia', async () => {
    const kv = memoryKV()
    const raw = { lessons: { 'p1-hola': lp(), 'p1-lineas': { ...lp(), primm: { step: 'PASO_VIEJO', predictionId: null } }, 'p1-comas': 'roto' } }
    await kv.set('progress', raw)
    await hydrateStores(kv)
    await nextTick()
    await flushPersistence()
    const saved = (await kv.get('progress')) as { lessons: Record<string, LessonProgress> }
    expect(saved.lessons['p1-hola']).toEqual(lp())
    expect(saved.lessons['p1-lineas']).toMatchObject({ baseDone: true, primm: { step: 'done' } })
    expect(saved.lessons['p1-comas']).toBeUndefined()
    expect(recovered.value).toEqual([{ key: 'progress', lost: ['lessons.p1-lineas', 'lessons.p1-comas'] }])
    expect(await kv.get('danado:progress')).toEqual(raw)
  })

  it('una preferencia inválida no borra estrellas ni temas', async () => {
    const kv = memoryKV()
    await kv.set('preferences', { ...DEFAULT_PREFERENCES, stars: 44, colorMode: 'fucsia' })
    await hydrateStores(kv)
    expect(usePreferencesStore().prefs).toMatchObject({ stars: 44, colorMode: 'light' })
  })

  it('abrir la app sin cambiar nada no reescribe lo guardado', async () => {
    const kv = memoryKV()
    await kv.set('progress', { lessons: { 'p1-hola': lp() } })
    await hydrateStores(kv)
    let writes = 0
    const set = kv.set
    kv.set = async (k, v) => (k === 'progress' && writes++, set(k, v))
    await nextTick()
    await flushPersistence()
    expect(writes).toBe(0)
  })

  it('si falla el guardado avisa y conserva el cambio para reintentar', async () => {
    const kv = memoryKV()
    await hydrateStores(kv)
    await nextTick()
    await flushPersistence()
    const set = kv.set
    kv.set = () => Promise.reject(new Error('sin espacio'))
    usePreferencesStore().addStars(3)
    await nextTick()
    await flushPersistence()
    expect(saveFailed.value).toBe(true)
    kv.set = set
    await flushPersistence()
    expect(saveFailed.value).toBe(false)
    expect(await kv.get('preferences')).toMatchObject({ stars: 3 })
  })

  it('dos pestañas: el avance de una llega a la otra y ninguno se pierde', async () => {
    const kv = memoryKV()
    await hydrateStores(kv)
    connectTabs('prueba')
    await nextTick()
    await flushPersistence()
    useProgressStore().state.lessons['p1-hola'] = lp()
    await nextTick() // cambio propio todavía sin guardar
    await kv.set('progress', { lessons: { 'p1-lineas': lp() } }) // la otra pestaña guardó
    const other = new BroadcastChannel('taller:prueba')
    other.postMessage('progress')
    await new Promise((r) => setTimeout(r, 50))
    other.close()
    await flushPersistence()
    expect(Object.keys(((await kv.get('progress')) as { lessons: object }).lessons).sort()).toEqual(['p1-hola', 'p1-lineas'])
  })

  it('unir avances conserva lo logrado en ambos', () => {
    const a = { lessons: { x: lp({ criteriaMet: ['a'], baseDone: false, primm: { step: 'modify', predictionId: 'p' } }) } }
    const b = { lessons: { x: lp({ criteriaMet: ['b'] }), y: lp() } }
    expect(mergeProgress(a, b).lessons).toMatchObject({ x: { baseDone: true, criteriaMet: ['a', 'b'], primm: { step: 'done' } }, y: { baseDone: true } })
  })

  it('migra las preferencias de la Fase 0 (localStorage) una sola vez', async () => {
    localStorage.setItem(LEGACY_PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFERENCES, stars: 30, colorMode: 'light' }))
    await hydrateStores(memoryKV())
    expect(usePreferencesStore().prefs).toMatchObject({ stars: 30, colorMode: 'light' })
    expect(localStorage.getItem(LEGACY_PREFS_KEY)).toBeNull()
  })
})
