<script setup lang="ts">
import { computed, ref } from 'vue'
import { CircleCheck, Eye, Hammer, PartyPopper, PencilLine, Play, Search, Sparkles } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import type { Lesson, PrimmConfig } from '@/core/curriculum/schema'
import { predictOptions } from '@/core/curriculum/predict'
import type { LessonProgress } from '@/core/curriculum/state-schema'

/** Guía de los 4 pasos (PRIMM por dentro): 1. Adivina → 2. Pruébalo → 3. Cámbialo → 4. Tu turno. */
const props = defineProps<{ lesson: Lesson & { primm: PrimmConfig }; progress: LessonProgress }>()
const emit = defineEmits<{ predict: [optionId: string]; skip: []; investigated: [] }>()
const choice = ref<string | null>(null)
const options = computed(() => predictOptions(props.lesson))

const met = (ids: string[]): boolean => ids.every((id) => props.progress.criteriaMet.includes(id))
const guessedRight = (): boolean => props.progress.primm.predictionId === props.lesson.primm.predict.answerId
const optionLabel = (id: string | null): string => props.lesson.primm.predict.options.find((o) => o.id === id)?.label ?? ''
</script>

<template>
  <div aria-live="polite">
    <!-- 1. Adivina (en 2 columnas solo si se entró directo al editor) -->
    <form v-if="progress.primm.step === 'predict'" class="space-y-3 rounded-2xl border-2 border-stage/30 bg-stage-soft p-4" @submit.prevent="choice && emit('predict', choice)">
      <p class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stage"><Sparkles class="size-4" aria-hidden="true" />Paso 1 · Adivina</p>
      <fieldset>
        <legend class="mb-2 text-lg font-bold">{{ lesson.primm.predict.question }}</legend>
        <label
          v-for="o in options"
          :key="o.id"
          class="mb-2 flex cursor-pointer items-center gap-2 rounded-xl border-2 border-border bg-surface px-3 py-2.5 transition has-[:checked]:border-stage has-[:focus-visible]:outline-2 hover:border-stage/60"
        >
          <input v-model="choice" type="radio" name="prediccion" :value="o.id" class="accent-[var(--stage)]" />
          <span class="font-mono">{{ o.label }}</span>
        </label>
      </fieldset>
      <div class="flex flex-wrap items-center gap-2">
        <BaseButton type="submit" variant="stage" class="w-full" :disabled="!choice" :title="choice ? 'Guardar tu respuesta' : 'Primero elige una opción'">Comprobar y probar</BaseButton>
        <BaseButton v-if="progress.baseDone" size="sm" variant="ghost" @click="emit('skip')">Saltar (ya completaste esta lección)</BaseButton>
      </div>
    </form>

    <!-- 2. Pruébalo (antes de ejecutar) -->
    <div v-else-if="progress.primm.step === 'run'" class="rounded-2xl border-2 border-stage/30 bg-stage-soft p-4">
      <p class="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stage"><Play class="size-4" aria-hidden="true" />Paso 2 · Pruébalo</p>
      <p class="text-lg font-semibold leading-snug">Pulsa <strong>Ejecutar</strong> y mira el resultado abajo.</p>
    </div>

    <!-- 2. Pruébalo (después de ejecutar): aviso amable sobre la predicción -->
    <div v-else-if="progress.primm.step === 'investigate'" class="space-y-3">
      <div class="tc-pop flex gap-3 rounded-2xl border-2 p-4" :class="guessedRight() ? 'border-success/50 bg-success/10' : 'border-info/50 bg-info/10'" role="status">
        <component :is="guessedRight() ? PartyPopper : Search" class="mt-0.5 size-6 shrink-0" :class="guessedRight() ? 'text-success' : 'text-info'" aria-hidden="true" />
        <div class="space-y-1">
          <p class="text-lg font-extrabold" :class="guessedRight() ? 'text-success' : 'text-info'">
            {{ guessedRight() ? '¡Acertaste tu predicción!' : 'Pasó otra cosa, ¡y así se aprende!' }}
          </p>
          <p v-if="!guessedRight()" class="text-sm">Tú dijiste <span class="font-mono font-semibold">{{ optionLabel(progress.primm.predictionId) }}</span>. Mira el resultado real abajo.</p>
          <p>{{ lesson.primm.predict.explanation }}</p>
        </div>
      </div>
      <div class="rounded-2xl border-2 border-stage/30 bg-stage-soft p-4">
        <p class="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stage"><Eye class="size-4" aria-hidden="true" />Paso 2 · Pruébalo</p>
        <p class="text-lg leading-snug">{{ lesson.primm.investigate.prompt }}</p>
        <BaseButton variant="stage" class="mt-3" @click="emit('investigated')">Ya lo entendí: ¡a cambiarlo!</BaseButton>
      </div>
    </div>

    <!-- 3. Cámbialo / 4. Tu turno -->
    <div v-else-if="progress.primm.step === 'modify' || progress.primm.step === 'make'" class="rounded-2xl border-2 border-stage/30 bg-stage-soft p-4">
      <p class="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stage">
        <component :is="progress.primm.step === 'modify' ? PencilLine : Hammer" class="size-4" aria-hidden="true" />
        {{ progress.primm.step === 'modify' ? 'Paso 3 · Cámbialo' : 'Paso 4 · Tu turno' }}
      </p>
      <p class="text-lg font-semibold leading-snug">{{ progress.primm.step === 'modify' ? lesson.primm.modify.prompt : lesson.primm.make.prompt }}</p>
      <p v-if="progress.primm.step === 'make' && met(lesson.primm.modify.criteriaIds)" class="mt-1 text-sm font-semibold text-success">Cambio logrado ✓</p>
    </div>

    <p v-else class="flex items-center gap-2 rounded-2xl bg-success/10 p-3 font-bold text-success"><CircleCheck class="size-5" aria-hidden="true" />¡Completaste los 4 pasos!</p>
  </div>
</template>
