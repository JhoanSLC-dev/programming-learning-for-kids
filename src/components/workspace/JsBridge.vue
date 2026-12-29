<script setup lang="ts">
import { computed } from 'vue'
import { parse, toJs } from '@/core/engines/pseint'

/** Puente ES → EN: equivalencias y tu programa traducido a JavaScript (solo para leer). */
const props = defineProps<{ code: string }>()
const translated = computed(() => {
  try {
    return toJs(parse(props.code))
  } catch {
    return null
  }
})
const PAIRS = [
  ['Escribir', 'console.log()'], ['<-', '='], ['Si … Entonces', 'if (…) {'], ['SiNo', '} else {'], ['Mientras … Hacer', 'while (…) {'],
  ['Para i <- 1 Hasta 10', 'for (let i = 1; i <= 10; i++)'], ['Y / O / NO', '&& / || / !'], ['=  /  <>', '===  /  !=='], ['SubProceso', 'function'],
] as const
</script>

<template>
  <div class="h-full space-y-4 overflow-auto p-3 text-sm">
    <p class="text-muted">Así se escribe lo mismo en JavaScript, el lenguaje de la Etapa 4. Solo es para comparar: aquí no se ejecuta.</p>
    <table class="w-full overflow-hidden rounded-lg border border-border font-mono text-xs">
      <thead class="bg-surface-2 text-left font-sans text-muted">
        <tr><th class="px-2 py-1.5 font-medium">PSeInt</th><th class="px-2 py-1.5 font-medium">JavaScript</th></tr>
      </thead>
      <tbody>
        <tr v-for="[es, en] in PAIRS" :key="es" class="border-t border-border">
          <td class="px-2 py-1.5 text-accent">{{ es }}</td>
          <td class="px-2 py-1.5 text-info">{{ en }}</td>
        </tr>
      </tbody>
    </table>
    <div>
      <h3 class="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Tu programa en JavaScript</h3>
      <pre v-if="translated" class="overflow-auto rounded-lg border border-border bg-surface-2 p-3 font-mono text-xs leading-relaxed">{{ translated }}</pre>
      <p v-else class="rounded-lg border border-dashed border-border p-3 text-muted">Cuando tu código no tenga errores de escritura, verás aquí su traducción.</p>
    </div>
  </div>
</template>
