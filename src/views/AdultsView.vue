<script lang="ts">
import { ref as sharedRef } from 'vue'
/** Se abre una vez por visita: no es una contraseña, solo evita entrar sin querer. */
const open = sharedRef(false)
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Lock, Printer } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { buildReport } from '@/core/curriculum/report'
import { stageMastery } from '@/core/curriculum/mastery'
import { OUTLINE } from '@/data/stages/outline'
import { usePreferencesStore } from '@/stores/preferences'
import { useProfilesStore } from '@/stores/profiles'
import { useProgressStore } from '@/stores/progress'

const prefs = usePreferencesStore()
const progress = useProgressStore()
const profiles = useProfilesStore()

const a = 12 + Math.floor(Math.random() * 7)
const b = 6 + Math.floor(Math.random() * 4)
const answer = ref('')
const wrong = ref(false)
function unlock(): void {
  open.value = Number(answer.value) === a * b
  wrong.value = !open.value
}

const report = computed(() => buildReport(OUTLINE, progress.state))
const name = computed(() => profiles.active?.name ?? 'Estudiante')
const day = (iso: string): string => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'long' })
const stages = computed(() =>
  OUTLINE.map((s) => {
    const skills = stageMastery(s, progress.state)
    return { ...s, skills, started: s.lessons.some((l) => progress.state.lessons[l.id]), done: s.lessons.filter((l) => l.kind !== 'extra' && progress.state.lessons[l.id]?.baseDone).length, total: s.lessons.filter((l) => l.kind !== 'extra').length }
  }).filter((s) => s.started),
)
const print = (): void => window.print()
</script>

<template>
  <form v-if="!open" class="mx-auto max-w-sm space-y-4 px-4 py-16 text-center" @submit.prevent="unlock">
    <Lock class="mx-auto size-8 text-muted" aria-hidden="true" />
    <h1 class="text-xl font-bold">Para familias y docentes</h1>
    <label class="block">
      <span class="text-muted">Para entrar, resuelve: ¿cuánto es {{ a }} × {{ b }}?</span>
      <input v-model="answer" inputmode="numeric" autocomplete="off" class="mt-2 w-full rounded-xl border border-border bg-surface px-4 py-2 text-center text-lg" />
    </label>
    <p v-if="wrong" class="text-sm text-danger" role="alert">Ese no es el resultado. Prueba otra vez.</p>
    <BaseButton type="submit" variant="primary" class="w-full">Entrar</BaseButton>
  </form>

  <div v-else class="mx-auto max-w-3xl space-y-6 px-4 py-8 print:max-w-none">
    <header class="flex flex-wrap items-center gap-3">
      <div>
        <h1 class="text-2xl font-bold">Informe de {{ name }}</h1>
        <p class="text-muted">{{ new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) }}</p>
      </div>
      <BaseButton class="ml-auto print:hidden" :icon="Printer" @click="print">Imprimir</BaseButton>
    </header>

    <dl class="grid gap-3 sm:grid-cols-3">
      <div class="rounded-2xl border border-border bg-surface p-4"><dt class="text-sm text-muted">Lecciones logradas</dt><dd class="text-2xl font-extrabold">{{ report.done }} de {{ report.total }}</dd></div>
      <div class="rounded-2xl border border-border bg-surface p-4"><dt class="text-sm text-muted">Días con avances</dt><dd class="text-2xl font-extrabold">{{ report.activeDays }}</dd></div>
      <div class="rounded-2xl border border-border bg-surface p-4"><dt class="text-sm text-muted">Último avance</dt><dd class="text-2xl font-extrabold">{{ report.lastDay ? day(report.lastDay) : 'Todavía no' }}</dd></div>
    </dl>

    <section v-if="stages.length" class="rounded-2xl border border-border bg-surface p-5">
      <h2 class="font-bold">Avance por etapa</h2>
      <ul class="mt-3 space-y-4">
        <li v-for="s in stages" :key="s.id">
          <p class="flex justify-between gap-2 font-semibold"><span>{{ s.order }}. {{ s.tech }}</span><span>{{ s.done }} de {{ s.total }}</span></p>
          <p class="text-sm text-muted">{{ s.skills.filter((k) => k.total).map((k) => `${k.label} ${k.mastered}/${k.total}`).join(' · ') }}</p>
        </li>
      </ul>
    </section>

    <section class="rounded-2xl border border-border bg-surface p-5">
      <h2 class="font-bold">Dónde insistió más</h2>
      <p v-if="!report.hard.length" class="mt-1 text-sm text-muted">Nada que destacar todavía.</p>
      <template v-else>
        <p class="mt-1 text-sm text-muted">Intentar muchas veces es buena señal. Un buen momento para acompañar: pídele que te explique con sus palabras qué hace cada línea.</p>
        <ul class="mt-3 divide-y divide-border">
          <li v-for="l in report.hard" :key="l.id" class="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
            <span class="font-semibold">{{ l.title }}</span>
            <span class="text-sm text-muted">{{ l.runs }} intentos · {{ l.errors }} con errores · {{ l.hints }} pistas · {{ l.done ? 'lograda' : 'en curso' }}</span>
          </li>
        </ul>
      </template>
    </section>

    <section v-if="report.recent.length" class="rounded-2xl border border-border bg-surface p-5">
      <h2 class="font-bold">Lo último que logró</h2>
      <ul class="mt-2 space-y-1 text-sm"><li v-for="l in report.recent" :key="l.id">{{ l.title }} <span class="text-muted">· {{ day(l.at) }}</span></li></ul>
    </section>

    <section class="space-y-3 rounded-2xl border border-border bg-surface p-5 print:hidden">
      <h2 class="font-bold">Modo tutor</h2>
      <label class="flex items-start justify-between gap-4 text-sm">
        <span>
          Modo tutor (desbloquear todas las lecciones)
          <span class="mt-0.5 block text-xs text-muted">Permite saltar o repasar libremente según la edad del estudiante. El progreso logrado no cambia.</span>
        </span>
        <input v-model="prefs.prefs.tutorMode" type="checkbox" role="switch" class="mt-1 size-4 shrink-0 accent-[var(--c-accent)]" />
      </label>
      <label v-if="prefs.prefs.tutorMode" class="ml-6 flex items-start justify-between gap-4 border-l-2 border-border pl-4 text-sm">
        <span>
          Saltar el paso «1. Adivina»
          <span class="mt-0.5 block text-xs text-muted">Las lecciones empiezan directo en «2. Pruébalo». Útil para repasar con estudiantes mayores.</span>
        </span>
        <input v-model="prefs.prefs.tutorSkipPredict" type="checkbox" role="switch" class="mt-1 size-4 shrink-0 accent-[var(--c-accent)]" />
      </label>
    </section>
    <p class="text-sm text-muted print:hidden">Todos los datos están solo en este navegador: no se envían a ningún sitio. Para llevarlos a otro equipo usa el respaldo de <RouterLink to="/ajustes" class="text-accent underline">Ajustes</RouterLink>.</p>
  </div>
</template>
