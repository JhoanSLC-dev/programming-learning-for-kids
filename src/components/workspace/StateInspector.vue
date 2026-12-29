<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ELEMENT_MARK, type JsValue } from '@/core/engines/sandbox'
import JsValueView from './JsValueView.vue'

/** Visualizador de memoria: las cajas de primer nivel de app.js, en vivo (se actualiza tras cada clic). */
const props = defineProps<{ state: Record<string, JsValue> }>()

const TYPE: Record<string, string> = { string: 'texto', number: 'número', boolean: 'sí/no', array: 'lista', object: 'objeto', null: 'vacía', element: 'elemento de la página' }
const typeOf = (v: JsValue): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'string' && v.startsWith(ELEMENT_MARK) ? 'element' : typeof v
const boxes = computed(() => Object.entries(props.state).map(([name, value]) => ({ name, value, type: TYPE[typeOf(value)] ?? '' })))

/** Las cajas que cambiaron en la última actualización hacen un pequeño salto. */
const changed = ref<string[]>([])
watch(
  () => props.state,
  (next, prev) => {
    changed.value = Object.keys(next).filter((k) => JSON.stringify(next[k]) !== JSON.stringify(prev?.[k]))
  },
)
</script>

<template>
  <div class="h-full overflow-auto p-3">
    <p v-if="!boxes.length" class="text-sm text-muted">Aquí aparecen las cajas que creas con let o const en app.js (fuera de las funciones).</p>
    <ul v-else class="space-y-2">
      <li
        v-for="b in boxes"
        :key="b.name"
        class="rounded-lg border border-variable/40 bg-variable/5 px-3 py-2"
        :class="{ 'tc-pop': changed.includes(b.name) }"
      >
        <div class="mb-1 flex items-center justify-between gap-2">
          <span class="font-mono text-sm font-semibold text-variable">{{ b.name }}</span>
          <span class="rounded bg-surface-2 px-1.5 py-0.5 text-xs text-muted">{{ b.type }}</span>
        </div>
        <JsValueView :value="b.value" />
      </li>
    </ul>
  </div>
</template>
