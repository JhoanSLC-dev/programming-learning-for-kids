<script setup lang="ts">
import { ref, watch } from 'vue'
import { ChevronDown, ChevronUp, Lightbulb, Search } from 'lucide-vue-next'
import RobotTuerca from '@/components/ui/RobotTuerca.vue'
import SpeakButton from '@/components/ui/SpeakButton.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import type { HumanError } from '@/core/errors/translate'

/** Lupa de errores. Capa 1: línea + explicación llana + qué se esperaba. Capa 2: pista. */
const props = defineProps<{ error: HumanError | null; hasRun: boolean; showHint: boolean; isBoss: boolean }>()
const emit = defineEmits<{ requestHint: [] }>()
const open = ref(false)
watch(
  () => props.error,
  (e) => {
    if (e) open.value = true
  },
)
</script>

<template>
  <div class="border-t border-border">
    <button
      class="flex w-full items-center gap-2 whitespace-nowrap px-4 py-2 text-sm text-muted hover:text-text"
      :aria-expanded="open"
      aria-controls="error-lens"
      @click="open = !open"
    >
      <Search class="size-4" aria-hidden="true" />
      Lupa de errores
      <span v-if="error" class="ml-2 rounded-full bg-danger/10 px-2 text-xs text-danger">1 problema</span>
      <span v-else-if="hasRun" class="ml-2 rounded-full bg-success/10 px-2 text-xs text-success">Sin errores</span>
      <component :is="open ? ChevronDown : ChevronUp" class="ml-auto size-4" aria-hidden="true" />
    </button>
    <div v-show="open" id="error-lens" class="max-h-64 overflow-auto px-4 pb-3 text-sm" aria-live="polite">
      <p v-if="!error" class="text-muted">
        {{ hasRun ? 'Todo en orden.' : 'Ejecuta o revisa tu código y aquí verás cualquier problema explicado con palabras sencillas.' }}
      </p>
      <div v-else class="space-y-2">
        <div class="flex items-start gap-3">
        <RobotTuerca class="w-10 shrink-0" mood="pensando" />
        <div class="min-w-0 flex-1 space-y-2">
        <p class="font-semibold">
          <span v-if="error.line" class="mr-1 rounded bg-danger/10 px-1.5 font-mono text-xs text-danger">Línea {{ error.line }}</span>
          {{ error.title }}
        </p>
        <p>{{ error.explanation }}</p>
        <p class="text-muted"><span class="font-medium text-text">La computadora esperaba:</span> {{ error.expected }}</p>
        </div>
        <SpeakButton :text="`${error.title}. ${error.explanation}`" />
        </div>

        <p v-if="isBoss" class="text-xs text-muted">En el Jefe de Etapa no hay pistas extra. La línea marcada te dice dónde mirar.</p>
        <p v-else-if="showHint" class="flex gap-2 rounded-lg bg-warning/10 p-2.5">
          <Lightbulb class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />{{ error.hint }}
        </p>
        <BaseButton v-else size="sm" variant="ghost" :icon="Lightbulb" @click="emit('requestHint')">Necesito una pista</BaseButton>

        <details class="text-xs text-muted">
          <summary class="cursor-pointer">Detalle técnico</summary>
          <code class="mt-1 block font-mono">{{ error.raw }}</code>
        </details>
      </div>
    </div>
  </div>
</template>
