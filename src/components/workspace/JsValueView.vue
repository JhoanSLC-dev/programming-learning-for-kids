<script setup lang="ts">
import { computed } from 'vue'
import { ELEMENT_MARK, type JsValue } from '@/core/engines/sandbox'

/** Un valor de JavaScript en palabras simples: listas y objetos se abren como cajas dentro de cajas. */
const props = withDefaults(defineProps<{ value: JsValue; depth?: number }>(), { depth: 0 })

const kind = computed(() =>
  props.value === null ? 'null' : Array.isArray(props.value) ? 'array' : typeof props.value === 'string' && props.value.startsWith(ELEMENT_MARK) ? 'element' : typeof props.value,
)
const entries = computed<[string, JsValue][]>(() => {
  const v = props.value
  if (Array.isArray(v)) return v.map((x, i) => [String(i), x])
  if (v !== null && typeof v === 'object') return Object.entries(v)
  return []
})
const summary = computed(() => {
  const n = entries.value.length
  return kind.value === 'array' ? `lista · ${n} ${n === 1 ? 'elemento' : 'elementos'}` : `objeto · ${n} ${n === 1 ? 'dato' : 'datos'}`
})
</script>

<template>
  <span v-if="kind === 'element'" class="font-mono text-action" title="Un elemento de tu página">{{ String(value).slice(1) }}</span>
  <span v-else-if="kind === 'string'" class="break-words font-mono text-string">"{{ value }}"</span>
  <span v-else-if="kind === 'number'" class="font-mono text-number">{{ value }}</span>
  <span v-else-if="kind === 'boolean'" class="font-mono text-action">{{ value ? 'true' : 'false' }}</span>
  <span v-else-if="kind === 'null'" class="font-mono text-muted">null</span>
  <details v-else class="min-w-0" :open="depth < 2">
    <summary class="cursor-pointer select-none text-xs text-muted">{{ summary }}</summary>
    <ul class="mt-1 space-y-1 border-l-2 border-border pl-2">
      <li v-for="[k, v] in entries" :key="k" class="flex min-w-0 items-baseline gap-1.5 text-sm">
        <span class="shrink-0 font-mono text-xs" :class="kind === 'array' ? 'text-muted' : 'text-variable'">{{ kind === 'array' ? `[${k}]` : `${k}:` }}</span>
        <JsValueView class="min-w-0" :value="v" :depth="depth + 1" />
      </li>
      <li v-if="!entries.length" class="text-xs text-muted">(vacío)</li>
    </ul>
  </details>
</template>
