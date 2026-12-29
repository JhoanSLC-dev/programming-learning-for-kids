<script setup lang="ts">
import { computed } from 'vue'
import { Pause, Play, RotateCcw, ScanSearch, StepForward } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import type { ExecView } from '@/stores/workspace'
import { usePreferencesStore } from '@/stores/preferences'

/** PSeInt: Ejecutar / Pausar / Paso a paso / Reiniciar + velocidad. Web: Revisar (la vista previa ya es en vivo). */
const props = defineProps<{ exec: ExecView | null; blockedReason: string | null; mode?: 'step' | 'check' | 'server' | 'sql'; checking?: boolean; speedVisible?: boolean }>()
const emit = defineEmits<{ play: []; pause: []; step: []; restart: [] }>()
const prefs = usePreferencesStore()

const active = computed(() => props.exec !== null && (props.exec.status === 'paused' || props.exec.status === 'waiting-input'))
const status = computed(() => {
  const e = props.exec
  if (props.mode === 'server') {
    if (props.checking) return { text: 'Encendiendo y probando tu servidor…', tone: 'text-accent' }
    if (!e) return null
    return e.error ? { text: 'Hay un error que revisar', tone: 'text-danger' } : { text: 'Servidor revisado: mira los objetivos en la Lección', tone: 'text-success' }
  }
  if (props.mode === 'sql') {
    if (props.checking) return { text: 'Ejecutando tus consultas…', tone: 'text-accent' }
    if (!e) return null
    return e.error ? { text: 'Hay un error que revisar', tone: 'text-danger' } : { text: 'Listo: mira tus tablas en el Resultado', tone: 'text-success' }
  }
  if (props.mode === 'check') {
    if (props.checking) return { text: 'Revisando tu página…', tone: 'text-accent' }
    if (!e) return null
    return e.error ? { text: 'Hay un error que revisar', tone: 'text-danger' } : { text: 'Revisada: mira los criterios en la Misión', tone: 'text-success' }
  }
  if (!e) return null
  if (e.status === 'waiting-input') return { text: 'Esperando tu respuesta en la consola', tone: 'text-info' }
  if (e.status === 'done') return { text: 'Terminó', tone: 'text-success' }
  if (e.status === 'error') return { text: 'Se detuvo por un error', tone: 'text-danger' }
  if (e.playing) return { text: `Ejecutando línea ${e.line ?? ''}`, tone: 'text-accent' }
  return { text: `En pausa antes de la línea ${e.line ?? ''}`, tone: 'text-muted' }
})
</script>

<template>
  <div class="flex flex-wrap items-center gap-1 sm:gap-1.5">
    <BaseButton
      v-if="mode === 'check'"
      :variant="blockedReason ? 'secondary' : 'primary'"
      size="sm"
      :icon="ScanSearch"
      :disabled="blockedReason !== null || checking"
      :title="blockedReason ?? 'Revisar los criterios de tu página'"
      @click="emit('play')"
    >
      Revisar
    </BaseButton>
    <BaseButton
      v-else-if="mode === 'server' || mode === 'sql'"
      :variant="blockedReason ? 'secondary' : 'primary'"
      size="sm"
      :icon="Play"
      :disabled="blockedReason !== null || checking"
      :title="blockedReason ?? (mode === 'sql' ? 'Ejecutar tus consultas sobre la base de datos' : 'Encender tu servidor y revisar sus rutas')"
      @click="emit('play')"
    >
      Ejecutar
    </BaseButton>
    <BaseButton
      v-else-if="exec?.playing"
      variant="primary"
      size="sm"
      :icon="Pause"
      @click="emit('pause')"
    >
      Pausar
    </BaseButton>
    <BaseButton
      v-else
      :variant="blockedReason ? 'secondary' : 'primary'"
      size="sm"
      :icon="Play"
      :disabled="blockedReason !== null"
      :title="blockedReason ?? 'Ejecutar el programa'"
      @click="emit('play')"
    >
      {{ active ? 'Continuar' : 'Ejecutar' }}
    </BaseButton>
    <template v-if="mode === 'step'">
    <BaseButton size="sm" :icon="StepForward" :disabled="blockedReason !== null || exec?.status === 'waiting-input'" title="Ejecutar una línea y pausar" @click="emit('step')">
      Paso a paso
    </BaseButton>
    <BaseButton size="sm" variant="ghost" :icon="RotateCcw" :disabled="!exec" title="Detener y volver a empezar la ejecución" @click="emit('restart')">
      <span class="max-sm:sr-only">Reiniciar</span>
    </BaseButton>
    <label v-if="speedVisible" class="ml-1 flex items-center gap-1.5 text-xs text-muted">
      Velocidad
      <select v-model="prefs.prefs.runSpeed" class="rounded-md border border-border bg-surface-2 px-1.5 py-1 text-text">
        <option value="lento">Lenta</option>
        <option value="normal">Normal</option>
        <option value="rapido">Rápida</option>
        <option value="instantaneo">Al instante</option>
      </select>
    </label>
    </template>
    <p v-if="status" class="w-full text-xs" :class="status.tone" aria-live="polite">{{ status.text }}</p>
  </div>
</template>
