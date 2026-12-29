<script setup lang="ts">
import { computed } from 'vue'
import { Circle, CircleCheck, CircleDot } from 'lucide-vue-next'
import type { PrimmStep } from '@/core/curriculum/schema'

/** Los 4 pasos de una lección, sin jerga: Adivina → Pruébalo → Cámbialo → Tu turno. */
const STEPS = [
  { label: 'Adivina', of: ['predict'] },
  { label: 'Pruébalo', of: ['run', 'investigate'] },
  { label: 'Cámbialo', of: ['modify'] },
  { label: 'Tu turno', of: ['make'] },
] as const

const props = defineProps<{ current: PrimmStep }>()
const index = computed(() => (props.current === 'done' ? STEPS.length : STEPS.findIndex((s) => (s.of as readonly string[]).includes(props.current))))
</script>

<template>
  <!-- Pantallas angostas: solo el paso actual («2. Pruébalo · de 4»). -->
  <ol class="flex items-center gap-1" aria-label="Pasos de la lección">
    <li
      v-for="(step, i) in STEPS"
      :key="step.label"
      class="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs"
      :class="[i === index ? 'bg-accent font-semibold text-accent-fg' : i < index ? 'text-success' : 'text-muted', i !== index && 'max-md:hidden']"
      :aria-current="i === index ? 'step' : undefined"
    >
      <component :is="i < index ? CircleCheck : i === index ? CircleDot : Circle" class="size-3.5" aria-hidden="true" />
      <span>{{ i + 1 }}. {{ step.label }}<span v-if="i === index" class="md:hidden"> · de {{ STEPS.length }}</span></span>
      <span class="sr-only">{{ i < index ? '(hecho)' : i === index ? '(ahora)' : '(después)' }}</span>
    </li>
  </ol>
</template>
