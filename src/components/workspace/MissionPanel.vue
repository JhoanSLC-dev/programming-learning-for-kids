<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowRight, BookOpen, BookOpenText, ChevronDown, Circle, CircleCheck, FileCode, Lightbulb, Maximize2, SearchCheck, Sparkles, Star, Swords, Target } from 'lucide-vue-next'
import BasePanel from '@/components/ui/BasePanel.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import PrimmGate from './PrimmGate.vue'
import ConceptGuide from './ConceptGuide.vue'
import SyntaxParts from './SyntaxParts.vue'
import type { Lesson, PrimmConfig } from '@/core/curriculum/schema'
import type { LessonProgress } from '@/core/curriculum/state-schema'

/** companion: HTML que acompaña a una lección de CSS (solo lectura). */
/** next: siguiente lección base (si ya está abierta); extra: práctica opcional que sigue a esta lección. */
interface LessonLink {
  id: string
  title: string
}
const props = defineProps<{
  lesson: Lesson
  progress: LessonProgress
  companion?: string | null
  collapsible?: boolean
  next?: LessonLink | null
  extra?: LessonLink | null
  /** Por qué falta cada objetivo (última revisión). */
  feedback?: Record<string, string>
  /** Revisiones seguidas sin avanzar: a la segunda se ofrece la primera pista. */
  stuck?: number
}>()
const emit = defineEmits<{ collapse: []; predict: [optionId: string]; skip: []; investigated: []; hint: [] }>()

const cards = computed(() => props.lesson.conceptCards ?? [])
/** "Aprende primero" se ve en el escenario centrado; aquí queda el recordatorio y "Ver guía completa". */
const guideOpen = ref(false)
const criteriaDone = computed(() => props.lesson.criteria.filter((c) => props.progress.criteriaMet.includes(c.id)).length)
// Los retos se abren solos en cuanto se logra el objetivo base.
const showChallenges = ref(props.progress.baseDone)
watch(
  () => [props.lesson.id, props.progress.baseDone] as const,
  ([, done]) => (showChallenges.value = done),
)
const hintsShown = ref(0)
function showHint(): void {
  if (hintsShown.value >= props.lesson.hints.length) return
  hintsShown.value++
  emit('hint')
}
const autoHint = ref(false)
watch(
  () => props.stuck ?? 0,
  (n) => {
    if (n < 2 || hintsShown.value > 0 || !props.lesson.hints.length) return
    autoHint.value = true
    showHint()
  },
)
watch(
  () => props.lesson.id,
  () => {
    hintsShown.value = 0
    autoHint.value = false
  },
)
/** Solo se explica lo que ya se pidió: en Cámbialo, sus objetivos; en Pruébalo, ninguno. */
function whyNot(id: string): string | null {
  const step = props.progress.primm.step
  const p = props.lesson.primm
  if (isMet(id) || props.progress.baseDone) return null
  if (p && step !== 'make' && !(step === 'modify' && p.modify.criteriaIds.includes(id))) return null
  return props.feedback?.[id] ?? null
}
const primmLesson = computed(() => (props.lesson.primm ? (props.lesson as Lesson & { primm: PrimmConfig }) : null))
const isMet = (id: string): boolean => props.progress.criteriaMet.includes(id)
const KIND: Partial<Record<Lesson['kind'], string>> = { practice: 'Práctica', debug: 'Misión de rescate', extra: 'Práctica extra · opcional', boss: 'Jefe de etapa' }
</script>

<template>
  <BasePanel title="Lección" :icon="BookOpenText" class="h-full">
    <template v-if="collapsible" #actions>
      <button class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold text-muted hover:bg-surface-2 hover:text-text" title="Ocultar la lección para tener más espacio" @click="emit('collapse')">
        <Maximize2 class="size-3.5" aria-hidden="true" />Ampliar editor
      </button>
    </template>
    <div class="space-y-5 p-5 text-base">
      <!-- 1. Qué estás haciendo -->
      <header class="space-y-2">
        <h2 class="text-2xl font-extrabold leading-tight">{{ lesson.title }}</h2>
        <p class="flex gap-2 leading-relaxed text-muted"><Target class="mt-1 size-4 shrink-0 text-stage" aria-hidden="true" />{{ lesson.goal }}</p>
      </header>
      <p v-if="lesson.kind === 'boss'" class="flex items-center gap-2 rounded-xl bg-warning/10 px-3 py-2 font-semibold text-warning">
        <Swords class="size-4" aria-hidden="true" />Jefe de etapa: sin pistas guiadas.
      </p>
      <PrimmGate
        v-if="primmLesson"
        :lesson="primmLesson"
        :progress="progress"
        @predict="emit('predict', $event)"
        @skip="emit('skip')"
        @investigated="emit('investigated')"
      />
      <p v-else-if="!progress.baseDone" class="rounded-2xl border-2 border-stage/30 bg-stage-soft p-4 text-lg font-semibold leading-snug">
        <span class="mb-1 block text-xs font-bold uppercase tracking-wide text-stage">{{ KIND[lesson.kind] ?? 'Tu turno' }}</span>{{ lesson.goal }}
      </p>

      <!-- 2. Recordatorio de la guía -->
      <details v-if="cards.length" class="group rounded-2xl border border-border bg-surface-2/60">
        <summary class="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 font-bold">
          <BookOpen class="size-4 text-stage" aria-hidden="true" />Recordatorio de la guía
          <ChevronDown class="ml-auto size-4 text-muted transition group-open:rotate-180" aria-hidden="true" />
        </summary>
        <!-- Forma exacta de escribir cada orden (syntaxParts) y su consejo, sin volver al inicio. -->
        <ul class="space-y-3 border-t border-border px-4 py-3 text-[0.95rem]">
          <li v-for="c in cards" :key="c.title" class="space-y-1.5">
            <p class="font-semibold">{{ c.title }}</p>
            <SyntaxParts v-if="c.syntaxParts" :parts="c.syntaxParts" compact />
            <p v-else class="text-muted">{{ c.analogy }}</p>
            <p v-if="c.tip" class="flex gap-1.5 text-sm text-muted"><Lightbulb class="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />{{ c.tip }}</p>
          </li>
        </ul>
        <div class="px-4 pb-3"><BaseButton size="sm" :icon="BookOpen" @click="guideOpen = true">Ver guía completa</BaseButton></div>
      </details>
      <details v-if="companion" class="rounded-2xl border border-border">
        <summary class="flex cursor-pointer items-center gap-2 px-4 py-2 text-sm font-semibold text-muted hover:text-text">
          <FileCode class="size-3.5" aria-hidden="true" />Ver el HTML de esta página
        </summary>
        <pre class="max-h-64 overflow-auto border-t border-border px-4 py-2 font-mono text-xs leading-relaxed">{{ companion }}</pre>
      </details>

      <!-- 3. Objetivos verificables -->
      <section aria-labelledby="objetivos">
        <div class="mb-2 flex items-center gap-2">
          <h3 id="objetivos" class="text-sm font-bold uppercase tracking-wide text-muted">Objetivos</h3>
          <span v-if="progress.baseDone" class="ml-auto font-bold text-success">¡Logrado!</span>
          <span v-else class="ml-auto text-sm font-bold text-muted">{{ criteriaDone }} de {{ lesson.criteria.length }}</span>
        </div>
        <div class="mb-3 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label="Objetivos logrados" :aria-valuenow="criteriaDone" aria-valuemin="0" :aria-valuemax="lesson.criteria.length">
          <div class="h-full rounded-full bg-success transition-all" :style="{ width: `${(criteriaDone / lesson.criteria.length) * 100}%` }" />
        </div>
        <ul class="space-y-2" aria-live="polite">
          <li v-for="c in lesson.criteria" :key="c.id" class="flex gap-2.5 rounded-xl border px-3 py-2" :class="isMet(c.id) ? 'border-success/40 bg-success/10' : 'border-border'">
            <component :is="isMet(c.id) ? CircleCheck : Circle" class="mt-0.5 size-5 shrink-0" :class="isMet(c.id) ? 'text-success' : 'text-muted'" aria-hidden="true" />
            <div class="min-w-0">
              <span>{{ c.label }}</span>
              <span class="sr-only">{{ isMet(c.id) ? '(logrado)' : '(pendiente)' }}</span>
              <p v-if="whyNot(c.id)" class="mt-1 flex gap-1.5 break-words text-sm leading-snug text-info"><SearchCheck class="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{{ whyNot(c.id) }}</span></p>
            </div>
          </li>
        </ul>
      </section>

      <!-- 4. Logrado: qué sigue -->
      <section v-if="progress.baseDone && (next || extra)" class="space-y-2 rounded-2xl border-2 border-success/40 bg-success/10 p-3">
        <p class="font-bold text-success">¡Lección lograda! ¿Qué sigue?</p>
        <RouterLink v-if="next" :to="`/taller/${next.id}`" class="tc-press flex items-center gap-2 rounded-xl bg-stage px-4 py-2.5 font-bold text-stage-on [--press:color-mix(in_srgb,var(--stage)_70%,black)]">
          <span class="min-w-0 flex-1 truncate">Siguiente lección: {{ next.title }}</span><ArrowRight class="size-4 shrink-0" aria-hidden="true" />
        </RouterLink>
        <RouterLink v-if="extra" :to="`/taller/${extra.id}`" class="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-semibold text-warning hover:bg-warning/10">
          <Sparkles class="size-4 shrink-0" aria-hidden="true" />Opcional: {{ extra.title }}
        </RouterLink>
      </section>

      <section
        v-if="lesson.challenges.length"
        class="rounded-2xl border p-3"
        :class="progress.baseDone ? 'border-2 border-warning/50 bg-warning/10' : 'border-dashed border-border'"
      >
        <button class="flex w-full items-center gap-2 text-left font-bold" :aria-expanded="showChallenges" @click="showChallenges = !showChallenges">
          <Star class="size-4 text-warning" aria-hidden="true" />
          {{ progress.baseDone ? '¡Retos opcionales desbloqueados!' : 'Retos opcionales' }}
          <span class="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted">{{ progress.challengesDone.length }}/{{ lesson.challenges.length }}</span>
          <ChevronDown class="ml-auto size-4 text-muted transition" :class="showChallenges ? 'rotate-180' : ''" aria-hidden="true" />
        </button>
        <p v-if="!progress.baseDone && !showChallenges" class="mt-1 text-sm text-muted">Termina los objetivos y se abrirán solos. Puedes mirarlos antes.</p>
        <ul v-if="showChallenges" class="mt-3 space-y-2">
          <li v-for="ch in lesson.challenges" :key="ch.id" class="rounded-xl border border-border bg-surface p-3">
            <div class="flex items-center gap-2 font-semibold">
              <component :is="progress.challengesDone.includes(ch.id) ? CircleCheck : Circle" class="size-4" :class="progress.challengesDone.includes(ch.id) ? 'text-success' : 'text-muted'" aria-hidden="true" />
              {{ ch.title }}
              <span class="ml-auto inline-flex items-center gap-0.5 text-xs text-warning"><Star class="size-3" aria-hidden="true" />{{ ch.stars }}</span>
            </div>
            <p class="mt-1 text-muted">{{ ch.prompt }}</p>
          </li>
        </ul>
      </section>

      <section v-if="lesson.hints.length && !progress.baseDone" aria-live="polite">
        <p v-if="autoHint" class="mb-2 text-sm font-semibold text-stage">Vas cerca. Te dejo una pista por si te sirve:</p>
        <ol class="mb-2 space-y-2">
          <li v-for="(h, i) in lesson.hints.slice(0, hintsShown)" :key="i" class="rounded-xl bg-surface-2 p-3">
            <span class="mb-1 block text-xs text-muted">Pista {{ i + 1 }}</span>{{ h.text }}
          </li>
        </ol>
        <BaseButton v-if="hintsShown < lesson.hints.length" size="sm" variant="ghost" :icon="Lightbulb" @click="showHint">
          Ver pista {{ hintsShown + 1 }} de {{ lesson.hints.length }}
        </BaseButton>
      </section>
    </div>
    <BaseModal v-model="guideOpen" :title="lesson.title" wide>
      <ConceptGuide v-if="guideOpen" :cards="cards" all done-label="Cerrar guía" @done="guideOpen = false" />
    </BaseModal>
  </BasePanel>
</template>
