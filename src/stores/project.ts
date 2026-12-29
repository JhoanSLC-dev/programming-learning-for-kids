import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { SpiralProjectStateSchema, defaultProject, type SpiralProjectState } from '@/core/curriculum/state-schema'
import { loadValidated, onRemoteChange, persist } from './persistence'

export type ProjectFile = 'index.html' | 'styles.css' | 'app.js' | 'server.js'

/**
 * Proyecto en espiral: index.html, styles.css y app.js crecen lección a lección (y server.js en la Etapa 7).
 * `updatedAt === null` significa que el alumno todavía no eligió plantilla.
 */
export const useProjectStore = defineStore('project', () => {
  const state = ref<SpiralProjectState>(defaultProject())
  persist(state, 'project')
  const chosen = computed(() => state.value.updatedAt !== null)

  const load = (): Promise<SpiralProjectState | null> => loadValidated('project', SpiralProjectStateSchema, defaultProject())
  async function hydrate(): Promise<void> {
    state.value = (await load()) ?? defaultProject()
  }
  onRemoteChange('project', async (hasLocalChanges) => {
    const remote = hasLocalChanges ? null : await load()
    if (remote) state.value = remote
  })
  function choose(template: SpiralProjectState['template'], name: string): void {
    state.value.template = template
    state.value.name = name.trim().slice(0, 60) || defaultProject().name
    state.value.updatedAt = new Date().toISOString()
  }
  function file(name: ProjectFile): string | undefined {
    return state.value.files[name]
  }
  function write(name: ProjectFile, content: string): void {
    state.value.files[name] = content
    state.value.updatedAt = new Date().toISOString()
  }
  /** localStorage virtual del proyecto: no cambia updatedAt (son datos, no código). */
  function setStorage(next: Record<string, string>): void {
    state.value.storage = { ...next }
  }
  function replace(next: SpiralProjectState): void {
    state.value = structuredClone(next)
  }
  return { state, chosen, hydrate, choose, file, write, setStorage, replace }
})
