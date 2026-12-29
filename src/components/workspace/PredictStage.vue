<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowRight, BookOpen, Check, Code2, Sparkles, Target } from 'lucide-vue-next'
import ConceptGuide from './ConceptGuide.vue'
import SpeakButton from '@/components/ui/SpeakButton.vue'
import SqlGrid from './SqlGrid.vue'
import type { Lesson } from '@/core/curriculum/schema'
import { predictOptions } from '@/core/curriculum/predict'
import type { SqlTable } from '@/core/engines/sql'

/**
 * Escenario centrado (Aprende primero + 1. Adivina): una sola tarjeta protagonista.
 * Pestañas Guía | Reto dentro de la misma tarjeta; las opciones son tarjetas-botón grandes.
 */
const props = defineProps<{
  lesson: Lesson
  stageLabel: string
  /** Código de muestra (el del editor). */
  code: string
  /** Las tarjetas aún no se vieron: la guía va primero. */
  guidePending: boolean
  canBypass: boolean
  /** SQL: los datos sobre los que corre el programa (hay que verlos para adivinar). */
  tables?: SqlTable[] | null
}>()
const emit = defineEmits<{ guideDone: []; predict: [optionId: string]; bypass: [] }>()

type Tab = 'guia' | 'reto'
const cards = computed(() => props.lesson.conceptCards ?? [])
const predict = computed(() => props.lesson.primm?.predict ?? null)
const options = computed(() => predictOptions(props.lesson))
const tab = ref<Tab>(props.guidePending && cards.value.length ? 'guia' : 'reto')
const choice = ref<string | null>(null)
watch(
  () => props.lesson.id,
  () => {
    tab.value = props.guidePending && cards.value.length ? 'guia' : 'reto'
    choice.value = null
  },
)
const scroller = ref<HTMLElement>()
watch([tab, () => props.lesson.id], async () => {
  await nextTick()
  if (scroller.value) scroller.value.scrollTop = 0
})
const lines = computed(() => props.code.replace(/\s+$/, '').split('\n'))

function guideFinished(): void {
  emit('guideDone')
  if (predict.value) tab.value = 'reto'
}
function onOptionKey(e: KeyboardEvent, i: number): void {
  const opts = options.value
  const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
  if (!step || !opts.length) return
  e.preventDefault()
  const next = opts[(i + step + opts.length) % opts.length]!
  choice.value = next.id
  ;(e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(`[data-option="${next.id}"]`)?.focus()
}
</script>

<template>
  <div ref="scroller" class="h-full overflow-y-auto px-4 py-6 sm:py-10">
    <article class="tc-card mx-auto max-w-4xl rounded-3xl border-2 border-stage/30 bg-surface p-5 text-[1.05rem] sm:p-8" aria-labelledby="escenario-titulo">
      <header class="space-y-2">
        <p class="text-sm font-bold text-stage">{{ stageLabel }}</p>
        <h1 id="escenario-titulo" class="text-3xl font-extrabold tracking-tight sm:text-4xl">{{ lesson.title }}</h1>
        <!-- En la guía el reto queda discreto: aún no se vio el código que menciona. -->
        <p v-if="tab === 'guia' && cards.length" class="flex gap-1.5 text-sm leading-snug text-muted">
          <Target class="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span><strong class="font-semibold">Tu reto después de leer:</strong> {{ lesson.goal }}</span>
        </p>
        <p v-else class="flex gap-2 text-lg leading-relaxed"><Target class="mt-1.5 size-5 shrink-0 text-stage" aria-hidden="true" /><span>{{ lesson.goal }} <SpeakButton :text="lesson.goal" /></span></p>
      </header>

      <div class="mt-6 flex flex-wrap items-center gap-3">
      <div v-if="cards.length && predict" role="tablist" aria-label="Guía o reto" class="inline-flex rounded-2xl border border-border bg-surface-2 p-1 font-bold">
        <button
          v-for="t in [{ id: 'guia', label: 'Guía', icon: BookOpen }, { id: 'reto', label: 'Reto: adivina', icon: Sparkles }] as const"
          :key="t.id"
          role="tab"
          :aria-selected="tab === t.id"
          class="inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5"
          :class="tab === t.id ? 'bg-surface text-stage shadow-sm' : 'text-muted hover:text-text'"
          @click="tab = t.id"
        >
          <component :is="t.icon" class="size-4" aria-hidden="true" />{{ t.label }}
        </button>
      </div>
      <button v-if="canBypass" type="button" class="ml-auto text-sm text-muted underline-offset-4 hover:text-text hover:underline" @click="emit('bypass')">Ir directo al editor</button>
      </div>

      <section v-if="tab === 'guia' && cards.length" class="mt-6" role="tabpanel" aria-label="Guía">
        <ConceptGuide :cards="cards" :done-label="predict ? '¡Entendido, a adivinar!' : '¡Entendido, a probar!'" @done="guideFinished" />
      </section>

      <form v-else-if="predict" class="mt-6 space-y-5" role="tabpanel" aria-label="Reto" @submit.prevent="choice && emit('predict', choice)">
        <p class="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-stage"><Sparkles class="size-4" aria-hidden="true" />Paso 1 · Adivina antes de ejecutar</p>
        <!-- Código de muestra: alto ajustado a su contenido. -->
        <figure class="overflow-x-auto rounded-2xl border border-border bg-surface-2">
          <figcaption class="flex items-center gap-1.5 border-b border-border px-4 py-1.5 text-xs font-bold text-muted"><Code2 class="size-3.5" aria-hidden="true" />Este es el programa</figcaption>
          <pre class="min-w-max px-0 py-2 font-mono text-[0.95rem] leading-7"><code><span v-for="(l, i) in lines" :key="i" class="grid grid-cols-[2.5rem_auto]"><span class="select-none pr-3 text-right text-muted">{{ i + 1 }}</span><span class="whitespace-pre pr-4">{{ l || ' ' }}</span></span></code></pre>
        </figure>
        <figure v-if="tables?.length" class="space-y-2 rounded-2xl border border-border bg-surface-2 p-3">
          <figcaption class="text-xs font-bold text-muted">Estos son los datos de la base</figcaption>
          <div v-for="t in tables" :key="t.name" class="space-y-1">
            <p class="text-sm font-bold">{{ t.name }}</p>
            <SqlGrid :columns="t.columns" :rows="t.rows" :label="`Tabla ${t.name}`" compact class="bg-surface" />
          </div>
        </figure>
        <fieldset>
          <legend class="mb-3 text-xl font-extrabold">{{ predict.question }}</legend>
          <div role="radiogroup" :aria-label="predict.question" class="grid gap-3 sm:grid-cols-2">
            <button
              v-for="(o, i) in options"
              :key="o.id"
              type="button"
              role="radio"
              :data-option="o.id"
              :aria-checked="choice === o.id"
              :tabindex="choice === o.id || (!choice && i === 0) ? 0 : -1"
              class="tc-press flex min-h-16 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-mono text-base transition-colors"
              :class="choice === o.id ? 'border-stage bg-stage-soft text-text [--press:var(--stage)]' : 'border-border bg-surface hover:border-stage/60'"
              @click="choice = o.id"
              @keydown="onOptionKey($event, i)"
            >
              <span class="grid size-7 shrink-0 place-items-center rounded-full border-2 font-sans text-sm font-bold" :class="choice === o.id ? 'border-stage bg-stage text-stage-on' : 'border-border text-muted'">
                <Check v-if="choice === o.id" class="size-4" aria-hidden="true" /><template v-else>{{ String.fromCharCode(65 + i) }}</template>
              </span>
              <span class="whitespace-pre-wrap">{{ o.label }}</span>
            </button>
          </div>
        </fieldset>
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            :disabled="!choice"
            :title="choice ? 'Guarda tu respuesta y ejecuta el programa' : 'Primero elige una opción'"
            class="inline-flex h-14 items-center gap-2 rounded-2xl px-7 text-lg font-extrabold transition"
            :class="choice ? 'tc-press bg-stage text-stage-on [--press:color-mix(in_srgb,var(--stage)_70%,black)]' : 'cursor-not-allowed bg-surface-2 text-muted'"
          >
            Comprobar y probar<ArrowRight class="size-5" aria-hidden="true" />
          </button>
          <button v-if="cards.length" type="button" class="text-sm font-semibold text-stage underline-offset-4 hover:underline" @click="tab = 'guia'">Volver a la guía</button>
        </div>
      </form>
    </article>
  </div>
</template>
