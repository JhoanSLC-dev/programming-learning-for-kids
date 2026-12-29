import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { memoryKV } from '@/core/storage/kv'
import { hydrateStores } from '@/stores'
import { flushPersistence } from '@/stores/persistence'
import { usePreferencesStore } from '@/stores/preferences'
import { useProfilesStore } from '@/stores/profiles'
import { useCreationsStore } from '@/stores/creations'

beforeEach(() => setActivePinia(createPinia()))
/** Como recargar la página: stores nuevos sobre el mismo almacén. */
async function reopen(kv: ReturnType<typeof memoryKV>): Promise<void> {
  await nextTick()
  await flushPersistence()
  setActivePinia(createPinia())
  await hydrateStores(kv)
}

describe('perfiles', () => {
  it('quien ya tenía progreso conserva todo en el primer perfil', async () => {
    const kv = memoryKV()
    await kv.set('progress', { lessons: { 'p1-hola': { baseDone: true, criteriaMet: [], challengesDone: [], primm: { step: 'done', predictionId: null }, completedAt: null } } })
    await hydrateStores(kv)
    expect(useProfilesStore().active).toMatchObject({ id: 'main', name: 'Estudiante' })
  })

  it('una instalación nueva no tiene perfil (pasa por la bienvenida)', async () => {
    await hydrateStores(memoryKV())
    expect(useProfilesStore().active).toBeNull()
  })

  it('cada perfil guarda lo suyo y cambiar de persona no mezcla nada', async () => {
    const kv = memoryKV()
    await hydrateStores(kv)
    const sol = await useProfilesStore().create({ name: ' Sol ', avatar: 'gato' })
    usePreferencesStore().addStars(7)
    useCreationsStore().create('pseint', 'De Sol', { main: '' })
    const leo = await useProfilesStore().create({ name: 'Leo', avatar: 'pez' })
    await reopen(kv)
    expect(useProfilesStore().active).toEqual(leo)
    expect(usePreferencesStore().prefs.stars).toBe(0)
    expect(useCreationsStore().state.items).toEqual([])
    usePreferencesStore().addStars(2)
    await useProfilesStore().activate(sol.id)
    await reopen(kv)
    expect(useProfilesStore().active).toEqual({ id: 'main', name: 'Sol', avatar: 'gato' })
    expect(usePreferencesStore().prefs.stars).toBe(7)
    expect(useCreationsStore().state.items.map((c) => c.title)).toEqual(['De Sol'])
  })

  it('borrar un perfil borra solo sus datos, y el que está en uso no se borra', async () => {
    const kv = memoryKV()
    await hydrateStores(kv)
    const sol = await useProfilesStore().create({ name: 'Sol', avatar: 'gato' })
    usePreferencesStore().addStars(7)
    const leo = await useProfilesStore().create({ name: 'Leo', avatar: 'pez' })
    await reopen(kv)
    usePreferencesStore().addStars(2)
    await useProfilesStore().remove(leo.id)
    expect(useProfilesStore().state.list).toHaveLength(2)
    await useProfilesStore().activate(sol.id)
    await useProfilesStore().remove(leo.id)
    expect(await kv.get(`p:${leo.id}:preferences`)).toBeUndefined()
    expect(await kv.get('preferences')).toMatchObject({ stars: 7 })
  })
})
