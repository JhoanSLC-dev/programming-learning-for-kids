<script setup lang="ts">
import { computed } from 'vue'
import { HardDrive, Trash2 } from 'lucide-vue-next'
import type { JsValue } from '@/core/engines/sandbox'
import JsValueView from './JsValueView.vue'

/** Inspector de localStorage: la memoria del navegador de TU proyecto (separada de la del Taller). */
const props = defineProps<{ storage: Record<string, string>; scope: 'project' | 'lesson' }>()
const emit = defineEmits<{ clear: [] }>()

const parse = (text: string): JsValue | undefined => {
  try {
    const v = JSON.parse(text) as JsValue
    return typeof v === 'object' && v !== null ? v : undefined
  } catch {
    return undefined
  }
}
const items = computed(() => Object.entries(props.storage).map(([key, raw]) => ({ key, raw, json: parse(raw) })))
</script>

<template>
  <div class="flex h-full flex-col">
    <div class="flex items-center gap-2 border-b border-border px-3 py-2 text-xs text-muted">
      <HardDrive class="size-3.5 shrink-0" aria-hidden="true" />
      <p class="min-w-0 flex-1">
        {{ scope === 'project' ? 'Memoria de tu proyecto: se guarda aunque cierres el Taller.' : 'Memoria de esta lección: se borra al cerrar el Taller.' }}
        Está separada de la memoria del Taller.
      </p>
      <button
        class="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-text hover:bg-surface-2 disabled:opacity-50"
        :disabled="!items.length"
        :title="items.length ? 'Borra todo lo que tu app.js guardó y recarga la vista previa' : 'Todavía no hay nada guardado'"
        @click="emit('clear')"
      >
        <Trash2 class="size-3.5" aria-hidden="true" />Borrar memoria
      </button>
    </div>
    <div class="min-h-0 flex-1 overflow-auto p-3">
      <p v-if="!items.length" class="text-sm text-muted">Vacía. Guarda algo con localStorage.setItem("clave", texto).</p>
      <ul v-else class="space-y-2">
        <li v-for="it in items" :key="it.key" class="rounded-lg border border-border bg-surface-2/50 px-3 py-2">
          <p class="mb-1 text-xs text-muted">clave <span class="font-mono font-semibold text-variable">"{{ it.key }}"</span></p>
          <JsValueView v-if="it.json !== undefined" :value="it.json" />
          <p v-else class="break-words font-mono text-sm text-string">"{{ it.raw }}"</p>
          <p v-if="it.json !== undefined" class="mt-1 break-all font-mono text-xs text-muted">texto guardado: {{ it.raw.length > 120 ? `${it.raw.slice(0, 120)}…` : it.raw }}</p>
        </li>
      </ul>
    </div>
  </div>
</template>
