import { watch, type Ref } from 'vue'
import type { ZodType } from 'zod'
import { memoryKV, type KVStore } from '@/core/storage/kv'

/** Conecta stores con el KVStore activo. Guarda con debounce; flushPersistence() fuerza la escritura. */
let kv: KVStore = memoryKV()
const pending = new Map<string, () => Promise<void>>()
let timer: ReturnType<typeof setTimeout> | undefined

export const setKV = (store: KVStore): void => void (kv = store)
export const getKV = (): KVStore => kv

export async function flushPersistence(): Promise<void> {
  clearTimeout(timer)
  const jobs = [...pending.values()]
  pending.clear()
  await Promise.all(jobs.map((job) => job()))
}

export function persist<T>(source: Ref<T>, key: string): void {
  watch(
    source,
    (value) => {
      // JSON: los proxies de Vue no son clonables por IndexedDB.
      const snapshot = JSON.parse(JSON.stringify(value)) as unknown
      pending.set(key, () => kv.set(key, snapshot))
      clearTimeout(timer)
      timer = setTimeout(() => void flushPersistence(), 250)
    },
    { deep: true },
  )
}

/** Lee y valida. Datos corruptos o de otra versión → null (el store usa su valor por defecto). */
export async function loadValidated<T>(key: string, schema: ZodType<T>): Promise<T | null> {
  const raw = await kv.get(key)
  if (raw === undefined) return null
  const parsed = schema.safeParse(raw)
  return parsed.success ? parsed.data : null
}
