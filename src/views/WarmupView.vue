<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue'
import { ArrowRight, Check, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import RobotTuerca from '@/components/ui/RobotTuerca.vue'
import SqlGrid from '@/components/workspace/SqlGrid.vue'
import { findLesson } from '@/core/curriculum/mastery'
import { predictOptions } from '@/core/curriculum/predict'
import { WARMUP_SIZE, dueReviews } from '@/core/curriculum/review'
import type { Lesson } from '@/core/curriculum/schema'
import type { SqlTable } from '@/core/engines/sql'
import { inspectSql } from '@/core/engines/sql'
import { loadStage } from '@/data/stages/load'
import { OUTLINE } from '@/data/stages/outline'
import { useProgressStore } from '@/stores/progress'

/** Calentamiento: 3 preguntas de lecciones ya logradas, para no olvidarlas. */
interface Question {
  lesson: Lesson
  theme: string
  label: string
  tables: SqlTable[]
}
const progress = useProgressStore()
const questions = shallowRef<Question[] | null>(null)
const failed = ref(false)
const index = ref(0)
const picked = ref<string | null>(null)
const missed = ref<{ id: string; title: string }[]>([])
const feedback = ref<HTMLElement>()

async function start(): Promise<void> {
  questions.value = null
  failed.value = false
  index.value = 0
  picked.value = null
  missed.value = []
  try {
    const ids = dueReviews(OUTLINE, progress.state, new Date()).slice(0, WARMUP_SIZE)
    const out: Question[] = []
    for (const id of ids) {
      const { stage } = findLesson(OUTLINE, id)!
      const lesson = (await loadStage(stage.id)).lessons.find((l) => l.id === id)
      if (!lesson?.primm) continue
      const setup = lesson.sql?.setup
      const tables = setup === undefined ? [] : (await inspectSql({ setup, code: '', probes: [], references: [] })).before
      out.push({ lesson, theme: stage.theme, label: `Etapa ${stage.order} · ${stage.tech}`, tables })
    }
    questions.value = out
  } catch {
    failed.value = true
  }
}
onMounted(start)

const q = computed(() => questions.value?.[index.value] ?? null)
const predict = computed(() => q.value?.lesson.primm?.predict ?? null)
const code = computed(() => (q.value ? (q.value.lesson.scaffolding.starters[q.value.lesson.scaffolding.default] ?? '').trimEnd() : ''))
const right = computed(() => picked.value !== null && picked.value === predict.value?.answerId)
const total = computed(() => questions.value?.length ?? 0)

async function answer(id: string): Promise<void> {
  if (!q.value || picked.value !== null) return
  picked.value = id
  progress.review(q.value.lesson.id, right.value)
  if (!right.value) missed.value.push({ id: q.value.lesson.id, title: q.value.lesson.title })
  await nextTick()
  feedback.value?.focus()
}
function next(): void {
  index.value++
  picked.value = null
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8">
    <p v-if="failed" class="text-center">No pudimos preparar las preguntas. <button class="text-accent underline" @click="start">Intentar otra vez</button></p>
    <p v-else-if="!questions" class="text-center text-muted" role="status">Preparando tu calentamiento…</p>

    <section v-else-if="!q" class="tc-card rounded-3xl border border-border bg-surface p-8 text-center">
      <RobotTuerca class="mx-auto w-28" :mood="total ? 'fiesta' : 'feliz'" />
      <template v-if="total">
        <h1 class="mt-4 text-2xl font-extrabold">¡Calentamiento terminado!</h1>
        <p class="mt-1 text-muted">Recordaste {{ total - missed.length }} de {{ total }}. {{ missed.length ? 'Lo que no salió volverá pronto, para practicarlo otra vez.' : 'Tu memoria está en forma.' }}</p>
        <ul v-if="missed.length" class="mt-4 space-y-1">
          <li v-for="m in missed" :key="m.id"><RouterLink :to="`/taller/${m.id}`" class="font-bold text-accent underline">Repasar «{{ m.title }}»</RouterLink></li>
        </ul>
      </template>
      <template v-else>
        <h1 class="mt-4 text-2xl font-extrabold">Hoy no hay nada que repasar</h1>
        <p class="mt-1 text-muted">El calentamiento usa lecciones que lograste hace unos días. ¡Sigue avanzando!</p>
      </template>
      <RouterLink to="/" class="tc-press mt-6 inline-flex h-12 items-center rounded-xl bg-accent px-6 font-extrabold text-accent-fg">Volver al mapa</RouterLink>
    </section>

    <section v-else-if="predict" :key="q.lesson.id" class="tc-card rounded-3xl border-2 border-stage/30 bg-surface p-5 sm:p-8" :class="`stage-${q.theme}`">
      <p class="text-sm font-bold text-stage">Calentamiento · {{ index + 1 }} de {{ total }} · {{ q.label }}</p>
      <h1 class="mt-1 text-xl font-extrabold">¿Te acuerdas de «{{ q.lesson.title }}»?</h1>
      <pre class="mt-4 overflow-x-auto rounded-2xl border border-border bg-surface-2 px-4 py-3 font-mono text-[0.95rem] leading-7"><code>{{ code }}</code></pre>
      <div v-for="t in q.tables" :key="t.name" class="mt-3 space-y-1">
        <p class="text-sm font-bold">{{ t.name }}</p>
        <SqlGrid :columns="t.columns" :rows="t.rows" :label="`Tabla ${t.name}`" compact />
      </div>
      <h2 class="mt-5 text-lg font-bold">{{ predict.question }}</h2>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <button
          v-for="o in predictOptions(q.lesson)"
          :key="o.id"
          type="button"
          :aria-disabled="picked !== null"
          class="tc-press flex min-h-14 items-center gap-2 whitespace-pre-wrap rounded-2xl border-2 px-4 py-3 text-left font-mono"
          :class="picked !== null && o.id === predict.answerId ? 'border-success bg-success/10' : picked === o.id ? 'border-warning bg-warning/10' : 'border-border bg-surface hover:border-stage/60'"
          @click="answer(o.id)"
        >
          <Check v-if="picked !== null && o.id === predict.answerId" class="size-5 shrink-0 text-success" aria-hidden="true" />
          <X v-else-if="picked === o.id" class="size-5 shrink-0 text-warning" aria-hidden="true" />{{ o.label }}
        </button>
      </div>
      <div v-if="picked !== null" ref="feedback" tabindex="-1" role="status" class="mt-5 flex flex-wrap items-center gap-3 rounded-2xl p-4 outline-none" :class="right ? 'bg-success/10' : 'bg-warning/10'">
        <p class="min-w-0 flex-1"><strong>{{ right ? '¡Lo recordaste!' : 'Casi. Míralo otra vez:' }}</strong> {{ predict.explanation }}</p>
        <BaseButton variant="stage" @click="next">{{ index + 1 < total ? 'Siguiente' : 'Terminar' }}<ArrowRight class="size-4" aria-hidden="true" /></BaseButton>
      </div>
    </section>
  </div>
</template>
