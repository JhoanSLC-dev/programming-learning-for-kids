<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { AlertTriangle, ChevronRight, Info, OctagonX } from 'lucide-vue-next'
import type { ErrorRule } from '@/core/curriculum/schema'
import { classifyJsError, type ConsoleLine, type JsErrorInfo } from '@/core/engines/sandbox'
import { translateError } from '@/core/errors/translate'

/**
 * Consola amigable de la vista previa: console.log/warn/error y errores sin atrapar,
 * siempre traducidos por el Traductor Humano (el mensaje técnico queda como detalle).
 */
const props = defineProps<{ lines: ConsoleLine[]; errors: JsErrorInfo[]; rules: ErrorRule[] }>()
const emit = defineEmits<{ hoverLine: [line: number | null] }>()

type Entry = { kind: 'line'; line: ConsoleLine } | { kind: 'error'; error: JsErrorInfo; order: number }
/** Los errores van al final: casi siempre son lo último que pasó. */
const entries = computed<Entry[]>(() => [
  ...props.lines.map((line) => ({ kind: 'line' as const, line })),
  ...props.errors.map((error, order) => ({ kind: 'error' as const, error, order })),
])
const human = (e: JsErrorInfo) => translateError(classifyJsError(e.name, e.message, e.line), props.rules)

const box = ref<HTMLDivElement>()
watch(
  () => entries.value.length,
  () => void nextTick(() => box.value?.scrollTo({ top: box.value.scrollHeight })),
)
</script>

<template>
  <div ref="box" class="h-full overflow-auto p-2 font-mono text-sm" role="log" aria-label="Consola de tu página">
    <p v-if="!entries.length" class="p-1 font-sans text-sm text-muted">Usa console.log("…") en app.js para escribir aquí.</p>
    <template v-for="(e, i) in entries" :key="i">
      <div
        v-if="e.kind === 'line'"
        class="flex items-start gap-1.5 border-b border-border/60 px-1 py-1"
        :class="{ 'bg-warning/10': e.line.level === 'warn', 'bg-danger/10': e.line.level === 'error' }"
        @mouseenter="emit('hoverLine', e.line.line)"
        @mouseleave="emit('hoverLine', null)"
      >
        <AlertTriangle v-if="e.line.level === 'warn'" class="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
        <OctagonX v-else-if="e.line.level === 'error'" class="mt-0.5 size-3.5 shrink-0 text-danger" aria-hidden="true" />
        <Info v-else-if="e.line.level === 'info'" class="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden="true" />
        <ChevronRight v-else class="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden="true" />
        <span class="min-w-0 flex-1 whitespace-pre-wrap break-words">{{ e.line.text }}</span>
        <span v-if="e.line.line" class="shrink-0 text-xs text-muted">línea {{ e.line.line }}</span>
      </div>
      <div
        v-else
        class="my-1 rounded-md border border-danger/40 bg-danger/10 px-2 py-1.5 font-sans"
        role="alert"
        @mouseenter="emit('hoverLine', e.error.line)"
        @mouseleave="emit('hoverLine', null)"
      >
        <p class="flex items-center gap-1.5 text-sm font-semibold text-danger">
          <OctagonX class="size-4 shrink-0" aria-hidden="true" />{{ human(e.error).title }}
        </p>
        <p class="mt-0.5 text-sm">{{ human(e.error).explanation }}</p>
        <p class="mt-0.5 text-sm text-muted">Pista: {{ human(e.error).hint }}</p>
        <details class="mt-1 text-xs text-muted">
          <summary class="cursor-pointer">Mensaje técnico del navegador</summary>
          <p class="font-mono">{{ e.error.name }}: {{ e.error.message }}</p>
        </details>
      </div>
    </template>
  </div>
</template>
