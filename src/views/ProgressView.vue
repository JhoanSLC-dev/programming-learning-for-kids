<script setup lang="ts">
import { computed, ref } from 'vue'
import { CircleCheck, Download, Lock, Swords } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import StageIcon from '@/components/ui/StageIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import { STAGES } from '@/data/stages'
import { isLessonDone, isLessonUnlocked, stageMastery } from '@/core/curriculum/mastery'
import { useProgressStore } from '@/stores/progress'
import { usePreferencesStore } from '@/stores/preferences'
import { useProjectStore } from '@/stores/project'
import { PROJECT_BASE_HTML, fillTemplate } from '@/data/projects'
import { STAGE_7 } from '@/data/stages/stage-7-fullstack'
import { makeZip } from '@/core/export/zip'
import { projectBundle, slugify } from '@/core/export/project-bundle'

const progress = useProgressStore()
const prefs = usePreferencesStore()
const bossOf = (stageId: string) => STAGES.find((s) => s.id === stageId)?.lessons.find((l) => l.kind === 'boss')

const project = useProjectStore()
const fullstackBoss = STAGE_7.lessons.find((l) => l.kind === 'boss')!
const hasServer = computed(() => !!project.state.files['server.js']?.trim())
const downloaded = ref(false)
/** Tu proyecto en un .zip: página en public/, servidor, base y un README con los pasos para tu compu. */
function downloadProject(): void {
  const entries = projectBundle({
    name: project.state.name,
    files: project.state.files,
    baseHtml: fillTemplate(PROJECT_BASE_HTML, project.state),
    dbSetup: fullstackBoss.http!.db!,
  })
  const blob = new Blob([makeZip(entries)], { type: 'application/zip' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${slugify(project.state.name)}.zip`
  a.click()
  URL.revokeObjectURL(a.href)
  downloaded.value = true
}
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-8">
    <h1 class="text-2xl font-bold">Mi progreso</h1>
    <p class="mt-1 text-muted">Dominio por habilidad. Aquí no hay rachas ni vidas: avanzas a tu ritmo.</p>

    <section aria-labelledby="mi-proyecto" class="mt-6 flex flex-wrap items-center gap-3 rounded-[var(--radius-panel)] border border-border bg-surface p-5">
      <div class="min-w-0 flex-1">
        <h2 id="mi-proyecto" class="font-semibold">{{ project.chosen ? project.state.name : 'Tu proyecto' }}</h2>
        <p class="text-sm text-muted">
          <template v-if="!project.chosen">Cuando elijas tu proyecto en la Etapa 2, podrás llevártelo en un .zip.</template>
          <template v-else-if="hasServer">Página, servidor y base de datos en un .zip, con los pasos para abrirlo en tu compu.</template>
          <template v-else>Tu página en un .zip. Con el Jefe de la Etapa 7 se suman tu servidor y tu base de datos.</template>
        </p>
        <p v-if="downloaded" class="mt-1 text-sm text-success" role="status">Listo: busca el .zip en tus descargas.</p>
      </div>
      <BaseButton
        variant="primary"
        :icon="Download"
        :disabled="!project.chosen"
        :title="project.chosen ? undefined : 'Llega cuando elijas tu proyecto en la Etapa 2'"
        @click="downloadProject"
      >Descargar mi proyecto (.zip)</BaseButton>
    </section>

    <div class="mt-8 grid gap-4 md:grid-cols-2">
      <section v-for="stage in STAGES" :key="stage.id" class="rounded-[var(--radius-panel)] border border-border bg-surface p-5">
        <header class="flex items-center gap-2">
          <StageIcon :name="stage.icon" class="size-5 text-accent" />
          <h2 class="font-semibold">{{ stage.tech }}</h2>
          <span class="ml-auto text-xs text-muted">Etapa {{ stage.order }}</span>
        </header>
        <ul class="mt-4 space-y-3">
          <li v-for="m in stageMastery(stage, progress.state)" :key="m.skillId">
            <div class="flex justify-between text-sm">
              <span>{{ m.label }}</span>
              <span class="text-muted">{{ m.total ? `${m.mastered}/${m.total} dominadas` : 'Sin lecciones aún' }}</span>
            </div>
            <div
              class="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2"
              role="progressbar"
              :aria-label="`Dominio de ${m.label}`"
              :aria-valuenow="m.total ? Math.round((m.mastered / m.total) * 100) : 0"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div class="h-full rounded-full bg-accent transition-all" :style="{ width: `${m.total ? (m.mastered / m.total) * 100 : 0}%` }" />
            </div>
          </li>
        </ul>
        <div class="mt-4 flex items-center gap-2 border-t border-border pt-3 text-sm text-muted">
          <Swords class="size-4" aria-hidden="true" />
          Jefe de Etapa
          <template v-if="bossOf(stage.id)">
            <BaseBadge v-if="isLessonDone(progress.state, bossOf(stage.id)!.id)" tone="success" class="ml-auto"><CircleCheck class="size-3" aria-hidden="true" /> Vencido</BaseBadge>
            <RouterLink v-else-if="isLessonUnlocked(STAGES, progress.state, bossOf(stage.id)!.id, prefs.prefs.tutorMode)" :to="`/taller/${bossOf(stage.id)!.id}`" class="ml-auto text-accent underline">Enfrentarlo</RouterLink>
            <BaseBadge v-else class="ml-auto"><Lock class="size-3" aria-hidden="true" /> Bloqueado</BaseBadge>
          </template>
          <BaseBadge v-else class="ml-auto">En construcción</BaseBadge>
        </div>
      </section>
    </div>
  </div>
</template>
