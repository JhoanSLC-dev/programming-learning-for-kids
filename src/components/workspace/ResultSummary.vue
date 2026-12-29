<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, PartyPopper, Target } from 'lucide-vue-next'
import type { Lesson } from '@/core/curriculum/schema'
import type { LessonProgress } from '@/core/curriculum/state-schema'

/** Con Lección, Código y Resultado en pestañas: qué falta y cómo seguir, sin cambiar de pestaña a ciegas. */
const props = defineProps<{ lesson: Lesson; progress: LessonProgress; next: { id: string; title: string } | null; backLabel: string; feedback: Record<string, string> }>()
const emit = defineEmits<{ back: [] }>()
const missing = computed(() => props.lesson.criteria.filter((c) => !props.progress.criteriaMet.includes(c.id)))
const text = computed(() => {
  if (props.progress.primm.step === 'investigate') return props.progress.primm.predictionId === props.lesson.primm?.predict.answerId ? '¡Acertaste tu predicción! Mira por qué.' : 'Este es el resultado real. ¿Es lo que esperabas?'
  return missing.value.length ? (props.feedback[missing.value[0]!.id] ?? `Te falta: ${missing.value[0]!.label}`) : '¡Objetivos completos!'
})
</script>

<template>
  <div class="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm" :class="progress.baseDone ? 'border-success/40 bg-success/10' : 'border-stage/30 bg-stage-soft'" role="status">
    <component :is="progress.baseDone ? PartyPopper : Target" class="size-4 shrink-0" :class="progress.baseDone ? 'text-success' : 'text-stage'" aria-hidden="true" />
    <p class="min-w-0 flex-1 leading-snug">{{ progress.baseDone ? '¡Lección lograda!' : text }}</p>
    <RouterLink v-if="progress.baseDone && next" :to="`/taller/${next.id}`" class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-stage px-3 py-1.5 font-bold text-stage-on">Siguiente<ArrowRight class="size-4" aria-hidden="true" /></RouterLink>
    <button v-else class="shrink-0 rounded-lg px-2 py-1.5 font-bold text-stage underline-offset-4 hover:underline" @click="emit('back')">{{ backLabel }}</button>
  </div>
</template>
