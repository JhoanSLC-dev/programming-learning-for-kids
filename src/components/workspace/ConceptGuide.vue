<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleCheck, Lightbulb, TriangleAlert } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import SpeakButton from '@/components/ui/SpeakButton.vue'
import ConceptVisual from './ConceptVisual.vue'
import ExampleOutput from './ExampleOutput.vue'
import SyntaxParts from './SyntaxParts.vue'
import type { ConceptCard } from '@/core/curriculum/schema'

/**
 * Tarjetas "Aprende primero", una a la vez: ilustración + explicación, pieza por pieza,
 * ejemplo → así se ve en pantalla, cuidado vs así sí, palabras y consejo.
 */
const props = defineProps<{ cards: ConceptCard[]; doneLabel: string; /** Recordatorio: también las tarjetas de «Saber más». */ all?: boolean }>()
const emit = defineEmits<{ done: [] }>()
const page = ref(0)
const expanded = ref(false)
/** Las primeras lecciones muestran lo justo; el resto queda en «Saber más». */
const shown = computed(() => (props.all || expanded.value ? props.cards : props.cards.filter((c) => !c.more)))
const extra = computed(() => props.cards.length - shown.value.length)
function learnMore(): void {
  expanded.value = true
  page.value++
}
watch(
  () => props.cards,
  () => {
    page.value = 0
    expanded.value = false
  },
)
const root = ref<HTMLElement>()
/** Cada tarjeta se lee desde arriba, no desde donde quedó la anterior. */
watch(page, async () => {
  await nextTick()
  root.value?.scrollIntoView?.({ block: 'start' })
})
const card = computed(() => shown.value[page.value]!)
const last = computed(() => page.value === shown.value.length - 1)
const spoken = computed(() => [card.value.title, card.value.analogy, card.value.comparison?.rightReason, card.value.tip].filter(Boolean).join('. '))
const noteFor = (line: number): string | undefined => card.value.example?.notes.find((n) => n.line === line)?.text
</script>

<template>
  <section ref="root" class="scroll-mt-4 space-y-4" aria-live="polite">
    <p class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stage">
      <BookOpen class="size-3.5" aria-hidden="true" />Aprende primero
      <span v-if="shown.length > 1" class="ml-auto flex items-center gap-1.5 normal-case tracking-normal text-muted">
        <span v-for="(_, i) in shown" :key="i" class="size-2 rounded-full" :class="i === page ? 'bg-stage' : 'bg-border'" aria-hidden="true" />
        {{ page + 1 }} de {{ shown.length }}
      </span>
    </p>

    <!-- 1. Ilustración + explicación cercana -->
    <div class="grid items-center gap-4 sm:grid-cols-[minmax(0,13rem)_1fr]">
      <ConceptVisual :kind="card.visual" class="rounded-2xl bg-stage-soft p-2" />
      <div class="space-y-2">
        <div class="flex flex-wrap items-center gap-x-3"><h3 class="text-xl font-extrabold">{{ card.title }}</h3><SpeakButton :text="spoken" /></div>
        <p class="text-[1.05rem] leading-relaxed">{{ card.analogy }}</p>
      </div>
    </div>

    <!-- 2. Anatomía de la orden -->
    <div v-if="card.syntaxParts" class="rounded-2xl bg-surface-2 p-3">
      <p class="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Pieza por pieza</p>
      <SyntaxParts :parts="card.syntaxParts" />
    </div>

    <!-- 3. Ejemplo → Así se ve en pantalla (un solo scroll horizontal por bloque, nunca líneas partidas) -->
    <div v-if="card.example" class="grid gap-3" :class="card.exampleOutput ? 'md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : ''">
      <figure class="min-w-0 overflow-hidden rounded-2xl border border-border">
        <figcaption class="border-b border-border bg-surface-2 px-3 py-1.5 text-xs font-bold text-muted">Ejemplo</figcaption>
        <div class="overflow-x-auto">
          <div class="min-w-max">
            <div v-for="(line, i) in card.example.code.split('\n')" :key="i" class="grid grid-cols-[2rem_auto] text-[0.95rem]">
              <span class="bg-surface-2 py-0.5 text-center font-mono text-xs leading-7 text-muted">{{ i + 1 }}</span>
              <div class="px-3 py-0.5">
                <code class="block whitespace-pre font-mono leading-7">{{ line || ' ' }}</code>
                <!-- La nota es prosa: se parte en renglones (ancho acotado) y no ensancha el bloque de código. -->
                <p v-if="noteFor(i + 1)" class="max-w-[min(28rem,calc(100vw-7rem))] pb-1 text-sm text-info">← {{ noteFor(i + 1) }}</p>
              </div>
            </div>
          </div>
        </div>
      </figure>
      <ExampleOutput v-if="card.exampleOutput" :output="card.exampleOutput" :code="card.example.code" />
    </div>

    <!-- 4. Cuidado con este error -->
    <div v-if="card.comparison" class="grid gap-3 sm:grid-cols-2">
      <div class="min-w-0 rounded-2xl border-2 border-danger/40 bg-danger/10 p-3">
        <p class="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold text-danger"><TriangleAlert class="size-4" aria-hidden="true" />Cuidado</p>
        <pre class="overflow-x-auto rounded-lg bg-surface px-2 py-1 font-mono text-sm leading-6"><code>{{ card.comparison.wrongCode }}</code></pre>
        <p class="mt-1.5 text-sm leading-snug">{{ card.comparison.wrongReason }}</p>
      </div>
      <div class="min-w-0 rounded-2xl border-2 border-success/40 bg-success/10 p-3">
        <p class="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold text-success"><CircleCheck class="size-4" aria-hidden="true" />Así sí</p>
        <pre class="overflow-x-auto rounded-lg bg-surface px-2 py-1 font-mono text-sm leading-6"><code>{{ card.comparison.rightCode }}</code></pre>
        <p class="mt-1.5 text-sm leading-snug">{{ card.comparison.rightReason }}</p>
      </div>
    </div>

    <!-- 5. Palabras de esta tarjeta + consejo -->
    <dl v-if="card.terms?.length" class="grid gap-1.5 rounded-2xl bg-surface-2 p-3">
      <div v-for="t in card.terms" :key="t.term" class="flex flex-wrap items-baseline gap-x-2">
        <dt class="font-mono font-semibold text-action">{{ t.term }}</dt>
        <dd class="text-muted">= {{ t.meaning }}</dd>
      </div>
    </dl>
    <p v-if="card.tip" class="flex gap-2 rounded-2xl border border-warning/40 bg-warning/10 p-3 text-[0.95rem] leading-snug">
      <Lightbulb class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" /><span><strong>Consejo:</strong> {{ card.tip }}</span>
    </p>

    <!-- flex-wrap: en celulares «¡Entendido, a probar!» baja a su propia fila en vez de salirse. -->
    <div class="flex flex-wrap items-center gap-2 pt-1">
      <BaseButton v-if="page > 0" variant="secondary" :icon="ArrowLeft" @click="page--">Anterior</BaseButton>
      <BaseButton v-if="last && extra > 0" variant="ghost" @click="learnMore">Saber más ({{ extra }})</BaseButton>
      <BaseButton v-if="!last" variant="stage" class="ml-auto" @click="page++">
        Siguiente<ArrowRight class="size-4" aria-hidden="true" />
      </BaseButton>
      <BaseButton v-else variant="stage" size="lg" class="ml-auto max-sm:grow" :icon="Check" @click="emit('done')">{{ doneLabel }}</BaseButton>
    </div>
  </section>
</template>
