/**
 * Almacén clave-valor local. IndexedDB si existe; si no (modo privado,
 * navegadores viejos) cae a localStorage; en último caso, memoria.
 * Los valores deben ser JSON-serializables.
 */
export type KVKind = 'indexeddb' | 'localstorage' | 'memory'

export interface KVStore {
  readonly kind: KVKind
  get(key: string): Promise<unknown>
  set(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
}

const DB_NAME = 'taller-codigo'
const STORE = 'kv'

const req = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })

export async function openIndexedDB(factory: IDBFactory = indexedDB): Promise<KVStore> {
  const open = factory.open(DB_NAME, 1)
  open.onupgradeneeded = () => open.result.createObjectStore(STORE)
  const db = await req(open)
  const tx = (mode: IDBTransactionMode): IDBObjectStore => db.transaction(STORE, mode).objectStore(STORE)
  return {
    kind: 'indexeddb',
    get: (key) => req(tx('readonly').get(key)),
    set: async (key, value) => {
      const store = tx('readwrite')
      const put = store.put(value, key)
      // Confirma ya: si la página se está cerrando, el navegador cancelaría la escritura.
      store.transaction.commit?.()
      await req(put)
    },
    delete: async (key) => void (await req(tx('readwrite').delete(key))),
  }
}

export function localStorageKV(storage: Storage, prefix = 'taller:kv:'): KVStore {
  return {
    kind: 'localstorage',
    get: async (key) => {
      const raw = storage.getItem(prefix + key)
      return raw === null ? undefined : (JSON.parse(raw) as unknown)
    },
    set: async (key, value) => storage.setItem(prefix + key, JSON.stringify(value)),
    delete: async (key) => storage.removeItem(prefix + key),
  }
}

export function memoryKV(): KVStore {
  const map = new Map<string, string>()
  return {
    kind: 'memory',
    get: async (key) => {
      const raw = map.get(key)
      return raw === undefined ? undefined : (JSON.parse(raw) as unknown)
    },
    set: async (key, value) => void map.set(key, JSON.stringify(value)),
    delete: async (key) => void map.delete(key),
  }
}

export async function createKV(): Promise<KVStore> {
  try {
    if (typeof indexedDB !== 'undefined') return await openIndexedDB()
  } catch {
    /* sigue al respaldo */
  }
  try {
    localStorage.setItem('taller:probe', '1')
    localStorage.removeItem('taller:probe')
    return localStorageKV(localStorage)
  } catch {
    return memoryKV()
  }
}
