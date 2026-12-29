<script setup lang="ts">
import { ArrowLeft, ChartBar, Hand, Keyboard, Settings } from 'lucide-vue-next'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'
import StepIndicator from './StepIndicator.vue'
import type { PrimmStep } from '@/core/curriculum/schema'
import { usePreferencesStore } from '@/stores/preferences'

defineProps<{ stageLabel: string; lessonTitle: string; primm: PrimmStep | null }>()
const store = usePreferencesStore()
const MODES = [
  { id: 'asistido', label: 'Con bloques', icon: Hand, help: 'Asistido: bloques que te ayudan a escribir el código' },
  { id: 'libre', label: 'Teclado', icon: Keyboard, help: 'Libre: escribes todo con el teclado' },
] as const
</script>

<template>
  <!-- Móvil: fila 1 = volver · título · iconos; fila 2 = paso actual · modo de trabajo. -->
  <header class="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b-2 border-stage/30 bg-surface px-2 py-1.5 md:gap-x-3 md:px-3 md:py-2">
    <RouterLink to="/" class="grid place-items-center rounded-lg p-1.5 text-muted max-md:min-w-11 hover:bg-surface-2 hover:text-text" aria-label="Volver al mapa de ruta">
      <ArrowLeft class="size-4" aria-hidden="true" />
    </RouterLink>
    <div class="min-w-0 flex-1 leading-tight md:flex-none">
      <p class="text-xs font-bold text-stage">{{ stageLabel }}</p>
      <h1 class="truncate text-base font-extrabold">{{ lessonTitle }}</h1>
    </div>

    <span class="order-last basis-full md:hidden" aria-hidden="true" />
    <StepIndicator v-if="primm" :current="primm" class="order-last md:order-none md:ml-2" />

    <div role="radiogroup" aria-label="Modo de trabajo" class="order-last ml-auto flex rounded-xl border border-border bg-surface-2 p-0.5 text-xs font-bold md:order-none">
      <button
        v-for="m in MODES"
        :key="m.id"
        role="radio"
        :aria-checked="store.prefs.workMode === m.id"
        :title="m.help"
        class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition"
        :class="store.prefs.workMode === m.id ? 'bg-surface text-text shadow-sm' : 'text-muted hover:text-text'"
        @click="store.prefs.workMode = m.id"
      >
        <component :is="m.icon" class="size-3.5" aria-hidden="true" />{{ m.label }}
      </button>
    </div>
    <div class="flex items-center gap-1">
      <RouterLink to="/progreso" class="inline-flex items-center justify-center gap-1.5 rounded-lg p-2 text-xs text-muted hover:bg-surface-2 hover:text-text max-md:min-w-11" aria-label="Ver mi progreso" title="Ver mi progreso">
        <ChartBar class="size-4" aria-hidden="true" /><span class="hidden xl:inline">Progreso</span>
      </RouterLink>
      <RouterLink to="/ajustes" class="inline-flex items-center justify-center gap-1.5 rounded-lg p-2 text-xs text-muted hover:bg-surface-2 hover:text-text max-md:min-w-11" aria-label="Ajustes y respaldo" title="Ajustes y respaldo de tu trabajo">
        <Settings class="size-4" aria-hidden="true" /><span class="hidden xl:inline">Ajustes</span>
      </RouterLink>
      <ThemeToggle />
    </div>
  </header>
</template>
