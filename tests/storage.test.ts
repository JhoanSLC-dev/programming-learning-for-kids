import { beforeEach, describe, expect, it } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { localStorageKV, memoryKV, openIndexedDB } from '@/core/storage/kv'
import { LEGACY_PREFS_KEY, DEFAULT_PREFERENCES } from '@/core/storage/preferences'
import { hydrateStores } from '@/stores'
import { flushPersistence } from '@/stores/persistence'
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

  it('migra las preferencias de la Fase 0 (localStorage) una sola vez', async () => {
    localStorage.setItem(LEGACY_PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFERENCES, stars: 30, colorMode: 'light' }))
    await hydrateStores(memoryKV())
    expect(usePreferencesStore().prefs).toMatchObject({ stars: 30, colorMode: 'light' })
    expect(localStorage.getItem(LEGACY_PREFS_KEY)).toBeNull()
  })
})
