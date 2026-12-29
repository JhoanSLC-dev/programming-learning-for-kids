<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Printer, Star } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import RobotTuerca from '@/components/ui/RobotTuerca.vue'
import { completedOn, isStageComplete } from '@/core/curriculum/diploma'
import { OUTLINE } from '@/data/stages/outline'
import { usePreferencesStore } from '@/stores/preferences'
import { useProfilesStore } from '@/stores/profiles'
import { useProgressStore } from '@/stores/progress'

/** Diploma de una etapa (/diploma/stage-1) o del curso completo (/diploma/curso). Se imprime o se guarda como PDF. */
const route = useRoute()
const progress = useProgressStore()
const prefs = usePreferencesStore()
const profiles = useProfilesStore()

const whole = computed(() => route.params.id === 'curso')
const stages = computed(() => (whole.value ? OUTLINE : OUTLINE.filter((s) => s.id === route.params.id)))
const earned = computed(() => stages.value.length > 0 && stages.value.every((s) => isStageComplete(s, progress.state)))
const date = computed(() => completedOn(stages.value, progress.state)?.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }))
const achievements = computed(() => (whole.value ? stages.value.map((s) => s.tech) : (stages.value[0]?.skills ?? []).map((s) => s.label)))
const frame = computed(() => prefs.prefs.diplomaFrame)
const print = (): void => window.print()
</script>

<template>
  <div v-if="!earned" class="mx-auto max-w-md px-4 py-16 text-center">
    <RobotTuerca class="mx-auto w-24" mood="pensando" />
    <h1 class="mt-4 text-xl font-bold">Este diploma todavía no está listo</h1>
    <p class="mt-1 text-muted">Lo recibes al lograr todas las lecciones {{ whole ? 'de las siete etapas' : 'de la etapa' }}. Las prácticas extra no hacen falta.</p>
    <RouterLink to="/progreso" class="mt-4 inline-block text-accent underline">Ver mi progreso</RouterLink>
  </div>
  <div v-else class="mx-auto max-w-4xl px-4 py-8 print:max-w-none print:p-0" :class="whole ? '' : `stage-${stages[0]!.theme}`">
    <div class="mb-4 flex flex-wrap items-center gap-3 print:hidden">
      <h1 class="text-2xl font-bold">Tu diploma</h1>
      <BaseButton class="ml-auto" variant="primary" :icon="Printer" @click="print">Imprimir o guardar como PDF</BaseButton>
    </div>
    <article
      class="relative grid place-items-center gap-4 overflow-hidden rounded-3xl bg-surface p-8 text-center sm:p-12"
      :class="frame === 'dorado' ? 'border-[10px] border-double border-warning' : frame === 'estrellas' ? 'border-4 border-dashed border-stage' : 'border-4 border-stage'"
      aria-label="Diploma"
    >
      <template v-if="frame === 'estrellas'">
        <Star v-for="p in ['left-5 top-5', 'right-5 top-5', 'left-5 bottom-5', 'right-5 bottom-5']" :key="p" class="absolute size-8 fill-current text-warning" :class="p" aria-hidden="true" />
      </template>
      <RobotTuerca class="w-28" mood="fiesta" />
      <p class="text-sm font-bold uppercase tracking-widest text-stage">Taller de Código</p>
      <p class="text-lg text-muted">Este diploma es de</p>
      <p class="max-w-full break-words text-4xl font-extrabold sm:text-5xl">{{ profiles.active?.name ?? 'Estudiante' }}</p>
      <p class="max-w-xl text-lg">
        <template v-if="whole">por completar las siete etapas y construir un proyecto con página, servidor y base de datos</template>
        <template v-else>por completar la Etapa {{ stages[0]!.order }}: <strong>{{ stages[0]!.title }}</strong> ({{ stages[0]!.tech }})</template>
      </p>
      <ul class="flex max-w-2xl flex-wrap justify-center gap-2">
        <li v-for="a in achievements" :key="a" class="rounded-full bg-stage-soft px-3 py-1 text-sm font-bold text-stage">{{ a }}</li>
      </ul>
      <p v-if="date" class="text-muted">{{ date }}</p>
    </article>
  </div>
</template>
