<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { AArrowDown, AArrowUp, SlidersHorizontal, Undo2 } from 'lucide-vue-next'
import type { ScaffoldingLevel } from '@/core/curriculum/schema'
import { usePreferencesStore } from '@/stores/preferences'

/**
 * Menú compacto "Opciones": velocidad (si no está a la vista), tamaño de letra,
 * nivel de ayuda (control manual del andamiaje) y volver al código inicial.
 */
const props = defineProps<{ levels: ScaffoldingLevel[]; showSpeed: boolean; canReset: boolean }>()
const level = defineModel<ScaffoldingLevel>('level', { required: true })
const emit = defineEmits<{ reset: [] }>()
const store = usePreferencesStore()
const open = ref(false)
const root = ref<HTMLElement>()

const LEVELS: Record<ScaffoldingLevel, { label: string; help: string }> = {
  completar: { label: 'Con huecos', help: 'Código casi listo con huecos ___ por llenar' },
  modificar: { label: 'Código listo para cambiar', help: 'Un programa que funciona y tú adaptas' },
  construir: { label: 'Hoja en blanco', help: 'Lo escribes todo tú' },
}

function changeFont(delta: number): void {
  store.prefs.editorFontSize = Math.min(24, Math.max(12, store.prefs.editorFontSize + delta))
}
function onOutside(e: Event): void {
  if (root.value && !root.value.contains(e.target as Node)) open.value = false
}
function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape') open.value = false
}
watch(open, (o) => {
  if (o) {
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('keydown', onKey)
  } else {
    document.removeEventListener('pointerdown', onOutside)
    document.removeEventListener('keydown', onKey)
  }
})
onBeforeUnmount(() => (open.value = false))
const resetDisabledTitle = (): string => (props.canReset ? 'Volver al código inicial' : 'Tu proyecto es trabajo acumulado: no se reinicia')
</script>

<template>
  <div ref="root" class="relative">
    <button
      class="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm text-muted hover:bg-surface-2 hover:text-text"
      :aria-expanded="open"
      aria-haspopup="true"
      title="Velocidad, letra, nivel de ayuda y más"
      @click="open = !open"
    >
      <SlidersHorizontal class="size-4" aria-hidden="true" /><span class="max-sm:sr-only">Opciones</span>
    </button>
    <div v-if="open" class="absolute right-0 top-full z-30 mt-1 w-72 space-y-4 rounded-xl border border-border bg-surface p-4 text-sm shadow-lg" role="group" aria-label="Opciones del editor">
      <label v-if="showSpeed" class="flex items-center justify-between gap-2">
        Velocidad al ejecutar
        <select v-model="store.prefs.runSpeed" class="rounded-md border border-border bg-surface-2 px-1.5 py-1">
          <option value="lento">Lenta</option>
          <option value="normal">Normal</option>
          <option value="rapido">Rápida</option>
          <option value="instantaneo">Al instante</option>
        </select>
      </label>
      <div class="flex items-center justify-between gap-2">
        <span>Tamaño de letra</span>
        <div class="flex items-center gap-1">
          <button class="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-text" aria-label="Letra más pequeña" title="Letra más pequeña" @click="changeFont(-1)">
            <AArrowDown class="size-4" aria-hidden="true" />
          </button>
          <span class="w-6 text-center font-mono text-xs" aria-live="polite">{{ store.prefs.editorFontSize }}</span>
          <button class="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-text" aria-label="Letra más grande" title="Letra más grande" @click="changeFont(1)">
            <AArrowUp class="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <fieldset v-if="levels.length > 1" class="space-y-1.5">
        <legend class="mb-1 text-xs font-semibold text-muted">Nivel de ayuda (para tutores)</legend>
        <label v-for="l in levels" :key="l" class="flex cursor-pointer items-start gap-2" :title="LEVELS[l].help">
          <input v-model="level" type="radio" name="nivel-ayuda" :value="l" class="mt-1 accent-[var(--c-accent)]" />
          <span>{{ LEVELS[l].label }}<span class="block text-xs text-muted">{{ LEVELS[l].help }}</span></span>
        </label>
      </fieldset>
      <button
        class="inline-flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-left hover:border-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border"
        :disabled="!canReset"
        :title="resetDisabledTitle()"
        @click="(emit('reset'), (open = false))"
      >
        <Undo2 class="size-4" aria-hidden="true" />Volver al código inicial
      </button>
    </div>
  </div>
</template>
