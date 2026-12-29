<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, Bug, Check, ChevronDown, Crown, Flame, FolderHeart, KeyRound, Lock, Sparkles, Star } from 'lucide-vue-next'
import StageIcon from '@/components/ui/StageIcon.vue'
import BackupReminder from '@/components/ui/BackupReminder.vue'
import RobotTuerca from '@/components/ui/RobotTuerca.vue'
import ModuleArt from '@/components/ui/ModuleArt.vue'
import { OUTLINE as STAGES } from '@/data/stages/outline'
import { baseLessons, isBaseLesson, isLessonDone, isLessonUnlocked, isStageUnlocked } from '@/core/curriculum/mastery'
import { WARMUP_SIZE, dueReviews } from '@/core/curriculum/review'
import type { StageModule } from '@/core/curriculum/schema'
import type { LessonOutline as Lesson, StageOutline as Stage } from '@/core/curriculum/outline'
import { useProgressStore } from '@/stores/progress'
import { usePreferencesStore } from '@/stores/preferences'
import { useProjectStore } from '@/stores/project'

const progress = useProgressStore()
const prefs = usePreferencesStore()
const project = useProjectStore()
const tutor = computed(() => prefs.prefs.tutorMode)

const warmup = Math.min(dueReviews(STAGES, progress.state, new Date()).length, WARMUP_SIZE)
const built = STAGES.filter((s) => s.lessons.length > 0)
const upcoming = STAGES.filter((s) => s.lessons.length === 0)

const done = (id: string): boolean => isLessonDone(progress.state, id)
const unlocked = (id: string): boolean => isLessonUnlocked(STAGES, progress.state, id, tutor.value)
const stageOpen = (s: Stage): boolean => isStageUnlocked(STAGES, progress.state, s.id, tutor.value)
/** Progreso por dominio: solo cuentan las lecciones base (las prácticas extra son opcionales). */
const baseDone = (lessons: Lesson[]): number => lessons.filter((l) => isBaseLesson(l) && done(l.id)).length
const baseTotal = (lessons: Lesson[]): number => lessons.filter(isBaseLesson).length
const pct = (lessons: Lesson[]): number => (baseTotal(lessons) ? Math.round((baseDone(lessons) / baseTotal(lessons)) * 100) : 0)

function groupsOf(stage: Stage): { module: StageModule; lessons: Lesson[] }[] {
  return (stage.modules ?? []).map((m) => ({ module: m, lessons: m.lessonIds.map((id) => stage.lessons.find((l) => l.id === id)!) }))
}

/** Misión actual: la primera lección base abierta y sin lograr. */
const current = computed(() => {
  for (const stage of built)
    for (const lesson of baseLessons(stage)) if (unlocked(lesson.id) && !done(lesson.id)) return { stage, lesson }
  return null
})
const currentModule = computed(() => current.value && groupsOf(current.value.stage).find((g) => g.module.lessonIds.includes(current.value!.lesson.id)))
/** Solo se ve abierta la etapa en curso; las demás se abren con un toque. */
const toggled = ref<Record<string, boolean>>({})
const expanded = (s: Stage): boolean => toggled.value[s.id] ?? s.id === current.value?.stage.id
/** Solo la primera lección cerrada de cada etapa dice qué falta; las demás muestran el candado (y el motivo al pasar el mouse). */
const firstLocked = computed(() => new Set(built.map((s) => baseLessons(s).find((l) => !unlocked(l.id))?.id).filter(Boolean)))
/** Acceso al proyecto en espiral: la última lección del proyecto que ya está abierta. */
const projectLesson = computed(() => [...built.flatMap((s) => s.lessons)].reverse().find((l) => l.project && unlocked(l.id)) ?? null)

function lockReason(stage: Stage, lesson: Lesson): string {
  if (lesson.kind === 'boss') return 'Se abre al lograr todas las lecciones de la etapa'
  if (lesson.kind === 'extra') return 'Se abre al lograr la lección anterior'
  const prev = baseLessons(stage)[baseLessons(stage).findIndex((l) => l.id === lesson.id) - 1]
  return prev ? `Se abre al lograr «${prev.title}»` : 'Se abre al terminar la etapa anterior'
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8 sm:py-10">
    <BackupReminder />
    <RouterLink v-if="warmup" to="/repaso" class="tc-card mb-6 flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 hover:border-accent">
      <Flame class="size-6 shrink-0 text-warning" aria-hidden="true" />
      <span class="min-w-0 flex-1"><strong class="block">Calentamiento</strong><span class="text-sm text-muted">{{ warmup === 1 ? '1 pregunta' : `${warmup} preguntas` }} de lo que ya sabes, para no olvidarlo.</span></span>
      <ArrowRight class="size-5 shrink-0 text-accent" aria-hidden="true" />
    </RouterLink>
    <!-- Continúa tu misión -->
    <section
      v-if="current"
      class="tc-card mb-10 grid gap-6 overflow-hidden rounded-3xl border-2 border-stage/40 bg-surface p-6 sm:p-8 md:grid-cols-[1fr_auto]"
      :class="`stage-${current.stage.theme}`"
      aria-labelledby="mision-actual"
    >
      <div class="min-w-0 space-y-3">
        <p class="text-sm font-bold text-stage">Continúa tu misión · Etapa {{ current.stage.order }} · {{ current.stage.tech }}</p>
        <h1 id="mision-actual" class="text-3xl font-extrabold tracking-tight sm:text-4xl">{{ current.lesson.title }}</h1>
        <p v-if="currentModule" class="text-muted">Bloque «{{ currentModule.module.title }}» · {{ baseDone(currentModule.lessons) }} de {{ baseTotal(currentModule.lessons) }} lecciones</p>
        <div class="flex items-center gap-3">
          <div
            class="h-3 max-w-md flex-1 overflow-hidden rounded-full bg-stage-soft"
            role="progressbar"
            :aria-label="`Progreso de la etapa ${current.stage.tech}`"
            :aria-valuenow="pct(current.stage.lessons)"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div class="h-full rounded-full bg-stage transition-all" :style="{ width: `${pct(current.stage.lessons)}%` }" />
          </div>
          <span class="text-sm font-bold text-stage">{{ pct(current.stage.lessons) }}%</span>
        </div>
        <div class="flex flex-wrap items-center gap-3 pt-2">
          <RouterLink
            :to="`/taller/${current.lesson.id}`"
            class="tc-press inline-flex h-12 items-center gap-2 rounded-xl bg-stage px-6 text-base font-extrabold text-stage-on [--press:color-mix(in_srgb,var(--stage)_70%,black)]"
          >
            Seguir aprendiendo<ArrowRight class="size-5" aria-hidden="true" />
          </RouterLink>
          <RouterLink
            v-if="projectLesson"
            :to="`/taller/${projectLesson.id}`"
            class="tc-press inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-surface px-4 font-bold"
          >
            <FolderHeart class="size-5 text-stage" aria-hidden="true" />{{ project.chosen ? project.state.name : 'Mi Catálogo' }}
          </RouterLink>
          <span v-else class="inline-flex h-12 cursor-not-allowed items-center gap-2 rounded-xl border border-dashed border-border px-4 text-sm text-muted" title="Tu proyecto en espiral empieza en la Etapa 2 (HTML)">
            <FolderHeart class="size-5" aria-hidden="true" />Mi Catálogo · llega en la Etapa 2
          </span>
        </div>
      </div>
      <div class="hidden place-items-center md:grid">
        <div class="grid size-36 place-items-center rounded-3xl bg-stage-soft text-stage">
          <RobotTuerca class="h-28" />
        </div>
      </div>
    </section>
    <header v-else class="mb-10">
      <div class="flex flex-wrap items-center gap-6">
        <RobotTuerca class="w-28" mood="fiesta" />
        <div class="min-w-0 flex-1">
          <h1 class="text-3xl font-extrabold">¡Terminaste las siete etapas!</h1>
          <p class="mt-2 text-muted">Ya sabes crear una página, un servidor y una base de datos. Llévate tu diploma, <RouterLink to="/libre" class="text-accent underline">inventa algo propio</RouterLink> o prueba las prácticas extra que te falten.</p>
          <RouterLink to="/diploma/curso" class="tc-press mt-3 inline-flex h-12 items-center rounded-xl bg-accent px-6 font-extrabold text-accent-fg">Ver mi diploma</RouterLink>
        </div>
      </div>
    </header>

    <p v-if="tutor" class="mb-6 inline-flex items-center gap-2 rounded-xl bg-info/10 px-3 py-1.5 text-sm text-info">
      <KeyRound class="size-4" aria-hidden="true" />Modo tutor activo: todas las lecciones están abiertas.
    </p>

    <!-- Etapas construidas -->
    <article v-for="stage in built" :key="stage.id" :class="[`stage-${stage.theme}`, expanded(stage) ? 'mb-12' : 'mb-4']" :aria-labelledby="`etapa-${stage.id}`">
      <header class="mb-4 flex flex-wrap items-center gap-4" :class="expanded(stage) ? '' : 'tc-card rounded-2xl border border-border bg-surface p-4'">
        <div class="grid size-14 shrink-0 place-items-center rounded-2xl bg-stage text-stage-on">
          <StageIcon :name="stage.icon" class="size-7" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-bold text-stage">Etapa {{ stage.order }} · {{ stage.tech }}</p>
          <h2 :id="`etapa-${stage.id}`" class="text-2xl font-extrabold">{{ stage.title }}</h2>
          <p class="text-sm text-muted">{{ stage.order > 1 ? stage.why : stage.summary }}</p>
        </div>
        <div class="w-full sm:w-56">
          <div class="mb-1 flex justify-between text-xs font-bold">
            <span class="text-muted">{{ stageOpen(stage) ? `${baseDone(stage.lessons)}/${baseTotal(stage.lessons)} lecciones` : 'Bloqueada' }}</span>
            <span class="text-stage">{{ pct(stage.lessons) }}%</span>
          </div>
          <div class="h-2.5 overflow-hidden rounded-full bg-stage-soft" role="progressbar" :aria-label="`Progreso de la etapa ${stage.tech}`" :aria-valuenow="pct(stage.lessons)" aria-valuemin="0" aria-valuemax="100">
            <div class="h-full rounded-full bg-stage transition-all" :style="{ width: `${pct(stage.lessons)}%` }" />
          </div>
        </div>
        <button
          class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold hover:border-stage max-sm:w-full max-sm:justify-center"
          :aria-expanded="expanded(stage)"
          :aria-controls="`lecciones-${stage.id}`"
          @click="toggled[stage.id] = !expanded(stage)"
        >
          {{ expanded(stage) ? 'Ocultar' : 'Ver lecciones' }}<span class="sr-only"> de {{ stage.tech }}</span>
          <ChevronDown class="size-4 transition" :class="expanded(stage) ? 'rotate-180' : ''" aria-hidden="true" />
        </button>
      </header>

      <div v-if="expanded(stage)" :id="`lecciones-${stage.id}`" class="grid gap-4 lg:grid-cols-2">
        <section v-for="g in groupsOf(stage)" :key="g.module.id" class="tc-card rounded-2xl border border-border bg-surface p-4" :aria-label="g.module.title">
          <header class="mb-3 flex items-center gap-3">
            <ModuleArt :art="g.module.art" class="h-14 w-32 shrink-0 rounded-xl bg-stage-soft" />
            <div class="min-w-0 flex-1">
              <h3 class="font-extrabold">{{ g.module.title }}</h3>
              <p class="text-xs text-muted">{{ g.module.blurb }}</p>
              <div class="mt-1.5 flex items-center gap-2">
                <div class="h-2 flex-1 overflow-hidden rounded-full bg-stage-soft" role="progressbar" :aria-label="`Progreso de ${g.module.title}`" :aria-valuenow="baseDone(g.lessons)" aria-valuemin="0" :aria-valuemax="baseTotal(g.lessons)">
                  <div class="h-full rounded-full bg-stage transition-all" :style="{ width: `${(baseDone(g.lessons) / baseTotal(g.lessons)) * 100}%` }" />
                </div>
                <span class="text-xs font-bold text-muted">{{ baseDone(g.lessons) }}/{{ baseTotal(g.lessons) }}</span>
              </div>
            </div>
          </header>

          <!-- Camino de nodos: la línea vertical une cada paso con el siguiente. -->
          <ol class="relative ml-4 border-l-2 border-dashed border-stage/30">
            <li v-for="lesson in g.lessons" :key="lesson.id" class="relative -ml-4 py-1">
              <component
                :is="unlocked(lesson.id) ? 'RouterLink' : 'div'"
                :to="unlocked(lesson.id) ? `/taller/${lesson.id}` : undefined"
                :title="unlocked(lesson.id) ? undefined : lockReason(stage, lesson)"
                class="group flex items-center gap-3 rounded-xl py-1 pr-2"
                :class="[
                  unlocked(lesson.id) ? 'hover:bg-stage-soft' : 'cursor-not-allowed',
                  lesson.kind === 'boss' ? 'border-2 border-warning/50 bg-warning/10 py-2 pl-1' : '',
                ]"
              >
                <!-- Nodo según el tipo -->
                <span
                  class="grid shrink-0 place-items-center rounded-full border-2"
                  :class="[
                    lesson.kind === 'extra' ? 'size-7 ml-0.5' : 'size-8',
                    done(lesson.id)
                      ? lesson.kind === 'debug' ? 'border-rescue bg-rescue text-surface' : lesson.kind === 'boss' ? 'border-warning bg-warning text-surface' : lesson.kind === 'extra' ? 'border-warning bg-warning/20 text-warning' : 'border-stage bg-stage text-stage-on'
                      : !unlocked(lesson.id) ? 'border-border bg-surface-2 text-muted'
                      : lesson.kind === 'debug' ? 'border-rescue bg-surface text-rescue' : lesson.kind === 'boss' ? 'border-warning bg-surface text-warning' : lesson.kind === 'extra' ? 'border-dashed border-warning bg-surface text-warning' : 'border-stage bg-surface text-stage',
                  ]"
                  aria-hidden="true"
                >
                  <Lock v-if="!unlocked(lesson.id)" class="size-3.5" />
                  <Bug v-else-if="lesson.kind === 'debug'" class="size-4" />
                  <Crown v-else-if="lesson.kind === 'boss'" class="size-4" />
                  <Star v-else-if="lesson.kind === 'extra'" class="size-3.5" />
                  <Check v-else-if="done(lesson.id)" class="size-4" />
                  <span v-else class="size-2.5 rounded-full bg-stage" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm" :class="[unlocked(lesson.id) ? 'font-semibold' : 'text-muted', lesson.kind === 'boss' ? 'font-extrabold' : '']">{{ lesson.title }}</span>
                  <span v-if="lesson.kind === 'debug'" class="block text-xs font-semibold text-rescue">Misión de rescate</span>
                  <span v-else-if="lesson.kind === 'boss'" class="block text-xs font-semibold text-warning">Jefe de etapa</span>
                  <span v-else-if="lesson.kind === 'extra'" class="block text-xs text-muted">Práctica extra · opcional</span>
                  <span v-if="!unlocked(lesson.id) && firstLocked.has(lesson.id)" class="block text-xs text-muted">{{ lockReason(stage, lesson) }}</span>
                </span>
                <ArrowRight v-if="current?.lesson.id === lesson.id" class="size-4 shrink-0 text-stage" aria-hidden="true" />
                <span class="sr-only">{{ done(lesson.id) ? '(lograda)' : unlocked(lesson.id) ? '(disponible)' : `(cerrada: ${lockReason(stage, lesson)})` }}</span>
              </component>
            </li>
          </ol>
        </section>
      </div>
    </article>

    <!-- Próximas etapas -->
    <section v-if="upcoming.length" aria-labelledby="proximas" class="rounded-3xl border border-dashed border-border bg-surface/70 p-5">
      <h2 id="proximas" class="mb-3 flex items-center gap-2 font-extrabold"><Sparkles class="size-4 text-accent" aria-hidden="true" />Próximas etapas en tu camino</h2>
      <ol class="grid gap-3 md:grid-cols-3">
        <li v-for="s in upcoming" :key="s.id" class="flex gap-3 rounded-2xl bg-surface p-3" :class="`stage-${s.theme}`">
          <div class="grid size-10 shrink-0 place-items-center rounded-xl bg-stage-soft text-stage">
            <StageIcon :name="s.icon" class="size-5" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold text-stage">Etapa {{ s.order }} · {{ s.tech }}</p>
            <p class="text-sm font-semibold">{{ s.title }}</p>
            <p class="mt-0.5 text-xs italic text-muted">{{ s.why }}</p>
          </div>
        </li>
      </ol>
    </section>
  </div>
</template>
