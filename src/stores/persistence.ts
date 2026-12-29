import { nextTick, ref, watch, type Ref } from 'vue'
import type { ZodType } from 'zod'
import { memoryKV, type KVStore } from '@/core/storage/kv'
import { repair } from '@/core/storage/repair'

/**
 * Conecta stores con el KVStore activo.
 * - Guarda con debounce; flushPersistence() fuerza la escritura (también al ocultar la página).
 * - Solo escribe si el valor cambió de verdad: leer o sincronizar nunca pisa lo guardado.
 * - Avisa a las otras pestañas, que vuelven a leer esa clave (onRemoteChange).
 */
let kv: KVStore = memoryKV()
const pending = new Map<string, string>()
const lastSaved = new Map<string, string>()
let timer: ReturnType<typeof setTimeout> | undefined

/** El último intento de guardar falló (sin espacio, navegador bloqueado…). */
export const saveFailed = ref(false)
/** Datos dañados que se rescataron al abrir. La copia original queda en `danado:<clave>`. */
export const recovered = ref<{ key: string; lost: string[] }[]>([])
export const DAMAGED_PREFIX = 'danado:'

export const setKV = (store: KVStore): void => {
  kv = store
  pending.clear()
  lastSaved.clear()
  recovered.value = []
  saveFailed.value = false
}
export const getKV = (): KVStore => kv

type RemoteHandler = (hasLocalChanges: boolean) => Promise<void>
const remoteHandlers = new Map<string, RemoteHandler>()
let channel: BroadcastChannel | null = null

/** Escucha a las otras pestañas del mismo perfil. `scope` separa perfiles. */
export function connectTabs(scope: string): void {
  channel?.close()
  if (typeof BroadcastChannel === 'undefined') return
  channel = new BroadcastChannel(`taller:${scope}`)
  channel.onmessage = (e: MessageEvent<unknown>) => {
    if (typeof e.data === 'string') void remoteHandlers.get(e.data)?.(pending.has(e.data))
  }
}
/** Qué hacer cuando otra pestaña guardó esta clave. */
export const onRemoteChange = (key: string, handler: RemoteHandler): void => void remoteHandlers.set(key, handler)

export async function flushPersistence(): Promise<void> {
  clearTimeout(timer)
  const jobs = [...pending]
  pending.clear()
  await Promise.all(
    jobs.map(async ([key, json]) => {
      try {
        await kv.set(key, JSON.parse(json))
        lastSaved.set(key, json)
        saveFailed.value = false
        channel?.postMessage(key)
      } catch {
        // Se conserva pendiente para el próximo intento, salvo que ya haya algo más nuevo.
        if (!pending.has(key)) pending.set(key, json)
        saveFailed.value = true
      }
    }),
  )
}

export function persist<T>(source: Ref<T>, key: string): void {
  watch(
    source,
    (value) => {
      // JSON: los proxies de Vue no son clonables por IndexedDB.
      const json = JSON.stringify(value)
      if (json === lastSaved.get(key)) return void pending.delete(key)
      pending.set(key, json)
      clearTimeout(timer)
      timer = setTimeout(() => void flushPersistence(), 250)
    },
    { deep: true },
  )
}

/**
 * Lee y valida. Si algo está dañado: guarda una copia del original, rescata lo que sirve
 * y lo anota en `recovered` para avisar. null = no había nada guardado.
 */
export async function loadValidated<T extends object>(key: string, schema: ZodType<T>, fallback: T, fixEntry?: (field: string, entry: unknown) => unknown): Promise<T | null> {
  const raw = await kv.get(key)
  if (raw === undefined) return null
  const { value, lost } = repair(raw, schema, fallback, fixEntry)
  if (lost.length) {
    await kv.set(DAMAGED_PREFIX + key, raw).catch(() => undefined)
    recovered.value = [...recovered.value, { key, lost }]
  } else lastSaved.set(key, JSON.stringify(value))
  return value
}

/** Guarda lo pendiente cuando la página se oculta o se cierra. */
export function flushOnHide(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushPersistence()
  })
  window.addEventListener('pagehide', () => void flushPersistence())
}

/** Espera a que los watchers anoten los cambios y los guarda ya. */
export async function saveNow(): Promise<void> {
  await nextTick()
  await flushPersistence()
}
