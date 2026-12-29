import { createKV, type KVStore } from '@/core/storage/kv'
import { scopedKV } from '@/core/storage/profiles'
import { DEFAULT_AVATAR } from '@/data/avatars'
import { setKV } from './persistence'
import { useCreationsStore } from './creations'
import { usePreferencesStore } from './preferences'
import { useProfilesStore } from './profiles'
import { useProgressStore } from './progress'
import { useWorkspaceStore } from './workspace'
import { useProjectStore } from './project'

/** Abre el almacenamiento local y carga los stores del perfil activo antes de montar la app. */
export async function hydrateStores(kv?: KVStore): Promise<KVStore> {
  const root = kv ?? (await createKV())
  const profiles = useProfilesStore()
  await profiles.hydrate(root)
  setKV(scopedKV(root, profiles.prefix()))
  await Promise.all([
    usePreferencesStore().hydrate(),
    useProgressStore().hydrate(),
    useWorkspaceStore().hydrate(),
    useProjectStore().hydrate(),
    useCreationsStore().hydrate(),
  ])
  // Ya usaba el taller antes de los perfiles: no pasa por la bienvenida.
  if (!profiles.active && Object.keys(useProgressStore().state.lessons).length) await profiles.create({ name: 'Estudiante', avatar: DEFAULT_AVATAR })
  return root
}
