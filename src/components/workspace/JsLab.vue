<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Brain, Database, HardDrive, Network, RotateCw, SquareTerminal } from 'lucide-vue-next'
import BaseTabs, { type TabItem } from '@/components/ui/BaseTabs.vue'
import WebPreview, { type PreviewJs } from './WebPreview.vue'
import JsConsole from './JsConsole.vue'
import StateInspector from './StateInspector.vue'
import StorageInspector from './StorageInspector.vue'
import ServerLab from './ServerLab.vue'
import TablesView from './TablesView.vue'
import type { ErrorRule } from '@/core/curriculum/schema'
import type { ConsoleLine, JsErrorInfo, JsValue } from '@/core/engines/sandbox'
import type { SqlTable } from '@/core/engines/sql'
import type { ServerView } from '@/stores/workspace'

/** Página con servidor (Etapa 7): sus peticiones y, si tiene base, sus tablas. */
export interface PageServerLab {
  view: ServerView
  /** Tablas iniciales de la base (undefined: el servidor no tiene base). */
  db?: SqlTable[] | null
}

/**
 * Laboratorio de JavaScript: la página arriba (siempre visible, porque ahí se hace clic)
 * y abajo Consola, Memoria (visualizador de estado) y localStorage.
 */
const props = defineProps<{
  doc: string
  js: PreviewJs
  blocked: string | null
  rules: ErrorRule[]
  storageScope: 'project' | 'lesson'
  server?: PageServerLab | null
}>()
const emit = defineEmits<{ storage: [storage: Record<string, string>]; hoverLine: [line: number | null]; restart: []; resetDb: [] }>()

type Tab = 'console' | 'memory' | 'storage' | 'network' | 'tables'
const active = ref<Tab>(props.server ? 'network' : 'console')
const lines = ref<ConsoleLine[]>([])
const errors = ref<JsErrorInfo[]>([])
const state = ref<Record<string, JsValue>>({})
const tabs = computed<TabItem<Tab>[]>(() => [
  { id: 'console', label: errors.value.length ? `Consola (${errors.value.length} ${errors.value.length === 1 ? 'error' : 'errores'})` : 'Consola', icon: SquareTerminal },
  { id: 'memory', label: 'Memoria', icon: Brain },
  ...(props.server
    ? [{ id: 'network' as const, label: props.server.view.log.some((e) => e.kind === 'exchange') ? `Red (${props.server.view.log.filter((e) => e.kind === 'exchange').length})` : 'Red', icon: Network }]
    : [{ id: 'storage' as const, label: 'localStorage', icon: HardDrive }]),
  ...(props.server?.db !== undefined ? [{ id: 'tables' as const, label: 'Base de datos', icon: Database }] : []),
])

const preview = ref<InstanceType<typeof WebPreview>>()
function onReload(): void {
  lines.value = []
  errors.value = []
  state.value = {}
}
/** Tras reiniciar el servidor, la página se vuelve a abrir para pedirle los datos otra vez. */
watch(
  () => props.server?.view.epoch,
  (now, before) => {
    if (now !== undefined && before !== undefined && now > before) preview.value?.reload()
  },
)
const restartServer = (): void => emit('restart')
const resetDb = (): void => emit('resetDb')
function clearMemory(): void {
  emit('storage', {})
  // la recarga lee la memoria ya vacía (el padre la actualiza de inmediato)
  setTimeout(() => preview.value?.reload(), 0)
}
</script>

<template>
  <div class="flex h-full flex-col">
    <div class="flex items-center gap-2 border-b border-border px-3 py-1.5 text-xs">
      <button
        class="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-text hover:bg-surface-2 disabled:opacity-50"
        :disabled="!!blocked"
        title="Vuelve a abrir tu página: app.js empieza de cero, pero localStorage recuerda"
        @click="preview?.reload()"
      >
        <RotateCw class="size-3.5" aria-hidden="true" />Recargar vista previa
      </button>
      <span class="min-w-0 truncate text-muted">Tu página se recarga sola cuando dejas de escribir.</span>
    </div>
    <WebPreview
      ref="preview"
      class="min-h-0 flex-[3]"
      :doc="doc"
      :js="js"
      :blocked="blocked"
      @reload="onReload"
      @console="lines.push($event)"
      @js-error="errors.push($event)"
      @state="state = $event"
      @storage="emit('storage', $event)"
    />
    <div class="flex min-h-0 flex-[2] flex-col border-t border-border">
      <BaseTabs v-model="active" :tabs="tabs" label="Herramientas de JavaScript" class="border-b border-border px-2 py-1" />
      <div role="tabpanel" class="min-h-0 flex-1">
        <JsConsole v-if="active === 'console'" :lines="lines" :errors="errors" :rules="rules" @hover-line="emit('hoverLine', $event)" />
        <StateInspector v-else-if="active === 'memory'" :state="state" />
        <ServerLab
          v-else-if="active === 'network' && server"
          :view="server.view"
          :blocked="blocked"
          :rules="rules"
          client="page"
          @restart="restartServer"
        />
        <div v-else-if="active === 'tables' && server" class="h-full overflow-auto p-3">
          <TablesView :base="server.db ?? null" :now="server.view.tables" :title="server.view.tables ? 'Así está la base del servidor' : 'Datos iniciales de la base'">
            <div class="flex flex-wrap items-center gap-2">
              <p class="min-w-0 flex-1 text-sm text-muted">Lo que tu página guarda llega aquí. Recargar la página no la borra.</p>
              <button
                class="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs hover:bg-surface-2 disabled:opacity-50"
                :disabled="server.view.status === 'off' || !!blocked"
                :title="server.view.status === 'off' ? 'El servidor se enciende cuando tu página le pide algo' : 'Servidor nuevo con los datos iniciales de la lección'"
                @click="resetDb"
              >
                Volver a los datos iniciales
              </button>
            </div>
          </TablesView>
        </div>
        <StorageInspector v-else :storage="props.js.storage" :scope="storageScope" @clear="clearMemory" />
      </div>
    </div>
  </div>
</template>
