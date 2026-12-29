import { defineStore } from 'pinia'
import { ref } from 'vue'
import { CreationsStateSchema, emptyCreations, type Creation, type CreationsState } from '@/core/curriculum/state-schema'
import { loadValidated, onRemoteChange, persist } from './persistence'

/** «Mis creaciones»: programas y páginas del modo libre. */
export const useCreationsStore = defineStore('creations', () => {
  const state = ref<CreationsState>(emptyCreations())
  persist(state, 'creations')
  const load = (): Promise<CreationsState | null> => loadValidated('creations', CreationsStateSchema, emptyCreations())
  onRemoteChange('creations', async (hasLocalChanges) => {
    const remote = await load()
    if (!remote) return
    if (!hasLocalChanges) return void (state.value = remote)
    // Las dos pestañas cambiaron algo: se conserva la versión más nueva de cada creación.
    const byId = new Map(remote.items.map((c) => [c.id, c]))
    for (const c of state.value.items) if ((byId.get(c.id)?.updatedAt ?? '') < c.updatedAt) byId.set(c.id, c)
    state.value = { items: [...byId.values()] }
  })
  async function hydrate(): Promise<void> {
    state.value = (await load()) ?? emptyCreations()
  }
  function create(kind: Creation['kind'], title: string, files: Creation['files']): Creation {
    const c: Creation = { id: crypto.randomUUID().slice(0, 8), kind, title, files, updatedAt: new Date().toISOString() }
    state.value.items = [c, ...state.value.items]
    return c
  }
  function edit(id: string, change: Partial<Pick<Creation, 'title' | 'files'>>): void {
    const c = state.value.items.find((x) => x.id === id)
    if (c) Object.assign(c, change, { updatedAt: new Date().toISOString() })
  }
  function remove(id: string): void {
    state.value.items = state.value.items.filter((c) => c.id !== id)
  }
  function replace(next: CreationsState): void {
    state.value = structuredClone(next)
  }
  return { state, hydrate, create, edit, remove, replace }
})
