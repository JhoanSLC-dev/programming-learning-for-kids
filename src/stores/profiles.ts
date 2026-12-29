import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { memoryKV, type KVStore } from '@/core/storage/kv'
import { MAIN_PROFILE, PROFILES_KEY, ProfilesStateSchema, profilePrefix, wipeProfile, type Profile, type ProfileInfo, type ProfilesState } from '@/core/storage/profiles'
import { DEFAULT_AVATAR } from '@/data/avatars'
import { saveNow } from './persistence'

const clean = (info: ProfileInfo): ProfileInfo => ({ name: info.name.trim().slice(0, 24) || 'Estudiante', avatar: info.avatar || DEFAULT_AVATAR })

/** Lista de perfiles de este navegador. Cambiar de perfil recarga la app con los datos de esa persona. */
export const useProfilesStore = defineStore('profiles', () => {
  const state = ref<ProfilesState>({ activeId: null, list: [] })
  let kv: KVStore = memoryKV()
  const active = computed<Profile | null>(() => state.value.list.find((p) => p.id === state.value.activeId) ?? null)
  const save = (): Promise<void> => kv.set(PROFILES_KEY, JSON.parse(JSON.stringify(state.value)))

  async function hydrate(store: KVStore): Promise<void> {
    kv = store
    const parsed = ProfilesStateSchema.safeParse(await kv.get(PROFILES_KEY))
    state.value = parsed.success ? parsed.data : { activeId: null, list: [] }
    if (!active.value) state.value.activeId = state.value.list[0]?.id ?? null
  }
  /** Prefijo de las claves del perfil activo. */
  const prefix = (): string => profilePrefix(state.value.activeId ?? MAIN_PROFILE)

  /** Crea un perfil y lo activa. El primero se queda con los datos que ya hubiera en este navegador. */
  async function create(info: ProfileInfo): Promise<Profile> {
    const id = state.value.list.length === 0 && state.value.activeId === null ? MAIN_PROFILE : crypto.randomUUID().replaceAll('-', '').slice(0, 8)
    const profile = { id, ...clean(info) }
    await saveNow()
    state.value = { activeId: id, list: [...state.value.list, profile] }
    await save()
    return profile
  }
  async function update(id: string, info: ProfileInfo): Promise<void> {
    state.value.list = state.value.list.map((p) => (p.id === id ? { id, ...clean(info) } : p))
    await save()
  }
  /** Guarda lo pendiente de la persona actual y deja listo el cambio (quien llama recarga la página). */
  async function activate(id: string): Promise<void> {
    if (!state.value.list.some((p) => p.id === id)) return
    await saveNow()
    state.value.activeId = id
    await save()
  }
  /** Borra un perfil que no esté en uso, con todos sus datos. */
  async function remove(id: string): Promise<void> {
    if (id === state.value.activeId) return
    state.value.list = state.value.list.filter((p) => p.id !== id)
    await save()
    await wipeProfile(kv, id)
  }
  return { state, active, hydrate, prefix, create, update, activate, remove }
})
