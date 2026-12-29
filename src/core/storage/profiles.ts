import { z } from 'zod'
import type { KVStore } from './kv'

/** Varias personas en el mismo equipo: cada perfil tiene su progreso, códigos, proyecto y estrellas. */
export const ProfileInfoSchema = z.object({ name: z.string().min(1).max(24), avatar: z.string().min(1) })
export type ProfileInfo = z.infer<typeof ProfileInfoSchema>
export const ProfileSchema = ProfileInfoSchema.extend({ id: z.string().regex(/^[a-z0-9]+$/) })
export type Profile = z.infer<typeof ProfileSchema>
export const ProfilesStateSchema = z.object({ activeId: z.string().nullable(), list: z.array(ProfileSchema) })
export type ProfilesState = z.infer<typeof ProfilesStateSchema>

/** El primer perfil usa las claves de siempre: quien ya tenía progreso no pierde nada. */
export const MAIN_PROFILE = 'main'
export const PROFILES_KEY = 'profiles'
export const PROFILE_KEYS = ['preferences', 'progress', 'workspace', 'project', 'creations'] as const

export const profilePrefix = (id: string): string => (id === MAIN_PROFILE ? '' : `p:${id}:`)

/** El mismo almacén, visto solo por un perfil. */
export function scopedKV(kv: KVStore, prefix: string): KVStore {
  if (!prefix) return kv
  return { kind: kv.kind, get: (k) => kv.get(prefix + k), set: (k, v) => kv.set(prefix + k, v), delete: (k) => kv.delete(prefix + k) }
}

/** Borra todos los datos de un perfil (también sus copias de datos dañados). */
export async function wipeProfile(kv: KVStore, id: string): Promise<void> {
  const scoped = scopedKV(kv, profilePrefix(id))
  await Promise.all(PROFILE_KEYS.flatMap((k) => [scoped.delete(k), scoped.delete(`danado:${k}`)]))
}
