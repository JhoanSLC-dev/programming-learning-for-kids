<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ConceptCard } from '@/core/curriculum/schema'
import SqlGrid from './SqlGrid.vue'

/**
 * "Así se ve en pantalla": el resultado real del ejemplo.
 * html = la página del ejemplo en un iframe SIN scripts (sandbox sin allow-scripts: solo se dibuja)
 * y sin clics; allow-same-origin solo sirve para medir su alto.
 */
const props = defineProps<{ output: NonNullable<ConceptCard['exampleOutput']>; code: string }>()
const mode = computed(() => props.output.mode ?? 'console')
const lines = computed(() => props.output.lines ?? [])
const BASE = '<style>html{color-scheme:light}body{margin:12px;font:15px/1.45 system-ui,sans-serif;color:black;background:white}</style>'
const srcdoc = computed(() => (props.output.page ? `${BASE}<style>${props.code}</style>${props.output.page}` : `${BASE}${props.code}`))
const height = ref(120)
function measure(e: Event): void {
  const doc = (e.target as HTMLIFrameElement).contentDocument
  if (doc) height.value = Math.min(Math.max(doc.documentElement.scrollHeight, 48), 360)
}
/** table: la primera línea son los títulos; las columnas se separan con « | ». */
const grid = computed(() => {
  const [head = '', ...rest] = lines.value
  return { columns: head.split(' | '), rows: rest.map((r) => r.split(' | ')) }
})
const boxes = computed(() => lines.value.map((l) => (l.includes(' = ') ? l.split(' = ') : [l, ''])))
</script>

<template>
  <figure class="flex min-w-0 flex-col overflow-hidden rounded-2xl border-2 border-stage/30 bg-surface">
    <figcaption class="border-b border-border bg-stage-soft px-3 py-1.5 text-xs font-bold text-stage">{{ output.caption ?? 'Así se ve en pantalla' }}</figcaption>
    <p v-if="output.inputs?.length" class="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-1.5 text-sm">
      <span class="font-semibold text-muted">Tú escribes:</span>
      <kbd v-for="(v, i) in output.inputs" :key="i" class="rounded-md border border-border bg-surface-2 px-1.5 font-mono">{{ v }}</kbd>
    </p>
    <iframe
      v-if="mode === 'html'"
      :srcdoc="srcdoc"
      sandbox="allow-same-origin"
      title="Vista previa del ejemplo"
      tabindex="-1"
      class="pointer-events-none w-full bg-white"
      :style="{ height: `${height}px` }"
      @load="measure"
    />
    <div v-else class="overflow-x-auto p-3">
      <SqlGrid v-if="mode === 'table'" :columns="grid.columns" :rows="grid.rows" label="Resultado del ejemplo" class="min-w-max" />
      <ul v-else-if="mode === 'bubbles'" class="min-w-max space-y-1.5">
        <li v-for="(l, i) in lines" :key="i" class="w-fit rounded-2xl rounded-bl-sm bg-stage-soft px-3 py-1 font-semibold whitespace-pre">{{ l }}</li>
      </ul>
      <ul v-else-if="mode === 'boxes'" class="flex min-w-max flex-wrap gap-2">
        <li v-for="([label, value], i) in boxes" :key="i" class="flex flex-col items-center">
          <span class="rounded-t-md border-2 border-b-0 border-variable/50 px-2 font-mono text-xs text-variable">{{ label }}</span>
          <span class="min-w-14 rounded-lg border-2 border-variable/50 bg-surface-2 px-3 py-1 text-center font-mono">{{ value || ' ' }}</span>
        </li>
      </ul>
      <pre v-else class="min-w-max font-mono" :class="mode === 'console' ? 'text-[0.95rem] leading-7' : 'text-sm leading-6'"><code><span v-for="(l, i) in lines" :key="i" class="block whitespace-pre">{{ l || ' ' }}</span></code></pre>
    </div>
  </figure>
</template>
