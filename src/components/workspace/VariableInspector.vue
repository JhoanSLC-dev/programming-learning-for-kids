<script setup lang="ts">
import { ref, watch } from 'vue'
import type { FrameView } from '@/core/engines'

/** Cajas de memoria: cada variable es una caja con etiqueta, tipo en palabras simples y valor; salta al cambiar. */
const props = defineProps<{ frames: FrameView[] | null; compact?: boolean }>()
const changed = ref(new Set<string>())
let previous = new Map<string, string | null>()
let timer: ReturnType<typeof setTimeout> | undefined

/** Tipo técnico de PSeInt → palabra cotidiana + color del rol. */
const KINDS: Record<string, { label: string; tone: string; help: string }> = {
  Entero: { label: 'número', tone: 'text-number', help: 'Entero: número sin decimales' },
  Real: { label: 'número', tone: 'text-number', help: 'Real: número con decimales' },
  número: { label: 'número', tone: 'text-number', help: 'Número' },
  Cadena: { label: 'texto', tone: 'text-string', help: 'Cadena: texto' },
  Lógico: { label: 'sí/no', tone: 'text-action', help: 'Lógico: Verdadero o Falso' },
}
const kindOf = (type: string): { label: string; tone: string; help: string } => KINDS[type] ?? { label: 'sin tipo', tone: 'text-muted', help: 'Todavía no tiene tipo' }

watch(
  () => props.frames,
  (frames) => {
    const next = new Map<string, string | null>()
    const diff = new Set<string>()
    frames?.forEach((f, depth) =>
      f.vars.forEach((v) => {
        const id = `${depth}:${v.name}`
        next.set(id, v.value)
        if (previous.has(id) ? previous.get(id) !== v.value : true) diff.add(id)
      }),
    )
    previous = next
    changed.value = diff
    clearTimeout(timer)
    timer = setTimeout(() => (changed.value = new Set()), 700)
  },
)
</script>

<template>
  <div class="h-full overflow-auto p-3">
    <p v-if="!frames || frames.every((f) => f.vars.length === 0)" class="rounded-lg border border-dashed border-border p-3 text-sm text-muted">
      Cuando tu programa cree cajas (variables), aparecerán aquí. Usa <strong>Paso a paso</strong> para verlas llenarse y cambiar.
    </p>
    <section v-for="(frame, depth) in frames ?? []" v-show="frame.vars.length" :key="depth" class="mb-3">
      <h3 v-if="(frames?.length ?? 0) > 1" class="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
        {{ depth === 0 ? `Algoritmo ${frame.name}` : `Dentro de ${frame.name}` }}
      </h3>
      <ul class="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2.5">
        <li
          v-for="v in frame.vars"
          :key="v.name"
          class="relative rounded-xl border-2 bg-surface pt-4 transition-colors duration-500"
          :class="[changed.has(`${depth}:${v.name}`) ? 'tc-pop border-variable bg-variable/10' : 'border-variable/40']"
        >
          <span class="absolute -top-2.5 left-2 max-w-[calc(100%-1rem)] truncate rounded-md border border-variable/50 bg-surface px-1.5 font-mono text-xs font-semibold text-variable" :title="`Caja ${v.name}`">
            {{ v.name }}
          </span>
          <p
            class="truncate px-2.5 text-center font-mono font-semibold"
            :class="[v.value === null ? 'text-sm font-normal italic text-muted' : kindOf(v.type).tone, compact ? 'text-base' : 'text-lg']"
            :title="v.value ?? 'vacía'"
          >
            {{ v.value ?? 'vacía' }}
          </p>
          <p class="mt-1 border-t border-border px-2 py-1 text-center text-[0.7rem]" :class="kindOf(v.type).tone" :title="kindOf(v.type).help">
            {{ kindOf(v.type).label }}
          </p>
        </li>
      </ul>
    </section>
  </div>
</template>
