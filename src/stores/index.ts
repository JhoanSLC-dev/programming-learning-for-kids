import { createKV, type KVStore } from '@/core/storage/kv'
import { setKV } from './persistence'
import { usePreferencesStore } from './preferences'
import { useProgressStore } from './progress'
import { useWorkspaceStore } from './workspace'
import { useProjectStore } from './project'

/** Abre el almacenamiento local y carga todos los stores antes de montar la app. */
export async function hydrateStores(kv?: KVStore): Promise<KVStore> {
  const store = kv ?? (await createKV())
  setKV(store)
  await Promise.all([
    usePreferencesStore().hydrate(),
    useProgressStore().hydrate(),
    useWorkspaceStore().hydrate(),
    useProjectStore().hydrate(),
  ])
  return store
}
