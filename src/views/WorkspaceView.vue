<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Globe, LayoutList, Lock } from 'lucide-vue-next'
import WorkspaceLayout, { type Focus } from '@/components/workspace/WorkspaceLayout.vue'
import ResultSummary from '@/components/workspace/ResultSummary.vue'
import WorkspaceHeader from '@/components/workspace/WorkspaceHeader.vue'
import MissionPanel from '@/components/workspace/MissionPanel.vue'
import PredictStage from '@/components/workspace/PredictStage.vue'
import EditorPanel from '@/components/workspace/EditorPanel.vue'
import LabPanel from '@/components/workspace/LabPanel.vue'
import CelebrationToast from '@/components/workspace/CelebrationToast.vue'
import ProjectPicker from '@/components/workspace/ProjectPicker.vue'
import BrowserBridge from '@/components/workspace/BrowserBridge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import type { WebLab } from '@/components/workspace/LabPanel.vue'
import type { LineMark } from '@/components/workspace/CodeEditor.vue'
import { OUTLINE } from '@/data/stages/outline'
import { loadStage } from '@/data/stages/load'
import { isStageComplete } from '@/core/curriculum/diploma'
import { findLesson, isLessonUnlocked, nextBaseLesson } from '@/core/curriculum/mastery'
import { canBypassStage, practiceStarted, showsMemory, workspaceMode } from '@/core/curriculum/workspace-mode'
import type { LabTab, Stage } from '@/core/curriculum/schema'
import { KEYWORDS_DISPLAY, normalize } from '@/core/engines/pseint'
import { topLevelNames } from '@/core/engines/sandbox'
import type { HttpRequest } from '@/core/engines/http-sim'
import { templateOf } from '@/data/projects'
import { useProgressStore } from '@/stores/progress'
import { useWorkspaceStore } from '@/stores/workspace'
import { useProjectStore } from '@/stores/project'
import { usePreferencesStore } from '@/stores/preferences'

const route = useRoute()
const progress = useProgressStore()
const ws = useWorkspaceStore()
const project = useProjectStore()
const prefs = usePreferencesStore()

/** El índice dice en qué etapa está; las lecciones de esa etapa se cargan al abrirla. */
const outline = computed(() => findLesson(OUTLINE, String(route.params.lessonId)))
const stage = shallowRef<Stage | null>(null)
const loadFailed = ref(false)
async function load(id: string | undefined): Promise<void> {
  loadFailed.value = false
  if (!id || stage.value?.id === id) return
  try {
    const s = await loadStage(id)
    if (outline.value?.stage.id === id) stage.value = s
  } catch {
    loadFailed.value = true
  }
}
watch(() => outline.value?.stage.id, load, { immediate: true })
const found = computed(() => (stage.value ? findLesson([stage.value], String(route.params.lessonId)) : null))
const unlocked = computed(() => outline.value !== null && isLessonUnlocked(OUTLINE, progress.state, outline.value.lesson.id, prefs.prefs.tutorMode))
watch(
  [found, unlocked],
  ([f, u]) => {
    if (f && u) ws.open(f.lesson)
  },
  { immediate: true },
)

const lesson = computed(() => found.value?.lesson ?? null)
const lp = computed(() => (lesson.value ? progress.view(lesson.value) : null))

// Modo tutor + "Saltar paso Adivina": la lección arranca en Pruébalo.
watch(
  [lesson, () => prefs.prefs.tutorMode && prefs.prefs.tutorSkipPredict],
  ([l, skip]) => {
    if (l && skip) progress.tutorSkipPredict(l)
  },
  { immediate: true },
)

// Escenario centrado (Aprende primero + Adivina) o práctica en 2 columnas.
const bypass = ref(false)
const justPredicted = ref(false)
let highlightTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => lesson.value?.id,
  () => {
    bypass.value = false
    justPredicted.value = false
  },
)
const guidePending = computed(() => !!lesson.value?.conceptCards?.length && !ws.guideSeen.includes(lesson.value.id) && !lp.value?.baseDone && !(lp.value && practiceStarted(!!lesson.value.primm, lp.value)))
const mode = computed(() =>
  workspaceMode({ hasPredict: !!lesson.value?.primm, step: lp.value?.primm.step ?? 'done', guidePending: guidePending.value, bypass: bypass.value }),
)
const canBypass = computed(() => canBypassStage(lp.value?.baseDone ?? false, prefs.prefs.tutorMode))
/** Guardar la predicción pasa a Pruébalo y ejecuta solo, para ver el resultado al instante. */
async function onPredict(optionId: string): Promise<void> {
  if (!lesson.value) return
  ws.markGuideSeen()
  progress.predict(lesson.value, optionId)
  await nextTick()
  ws.play()
  justPredicted.value = true
  clearTimeout(highlightTimer)
  highlightTimer = setTimeout(() => (justPredicted.value = false), 2500)
}
function onInvestigated(): void {
  if (!lesson.value) return
  ws.lastEvents = progress.finishInvestigate(lesson.value)
  look('ready')
}
function goToEditor(): void {
  ws.markGuideSeen()
  bypass.value = true
}
/** Con paneles en pestañas: al terminar se ve el Resultado; si hay un error, el Código con su Lupa. */
const focus = ref<Focus | null>(null)
const focusKey = ref(0)
function look(p: Focus): void {
  focus.value = p
  focusKey.value++
}
watch(
  () => [lesson.value?.id, ws.exec] as const,
  ([id, e], [prevId]) => {
    if (id !== prevId) return look('lesson')
    if (e?.status === 'done' || e?.status === 'waiting-input') look('result')
    else if (e?.status === 'error') look('editor')
  },
)
/** Etapa 1: Cajas de memoria solo con variables. */
const memoryVisible = computed(() => language.value === 'pseint' && showsMemory(ws.code, ws.exec?.frames ?? null))

/** Bloques donde la salida se ve como conversación (Escribir/Leer) por defecto. */
const BUBBLE_MODULES = ['primeras-palabras', 'cajas-de-memoria']
const bubbles = computed(() => {
  const f = found.value
  return !!f && (f.stage.modules ?? []).some((m) => BUBBLE_MODULES.includes(m.id) && m.lessonIds.includes(f.lesson.id))
})

/** Al lograrla: siguiente lección base y, si la hay, la práctica extra que la acompaña. */
const nextLinks = computed(() => {
  const f = found.value
  if (!f) return { next: null, extra: null }
  const nextBase = nextBaseLesson(f.stage, f.lesson.id)
  const after = f.stage.lessons[f.stage.lessons.findIndex((l) => l.id === f.lesson.id) + 1]
  const link = (l: { id: string; title: string } | undefined | null) => (l ? { id: l.id, title: l.title } : null)
  return { next: link(nextBase), extra: link(after?.kind === 'extra' ? after : null) }
})
/** Al vencer al Jefe con toda la etapa lograda: su diploma. */
const diplomaId = computed(() => (lesson.value?.kind === 'boss' && outline.value && isStageComplete(outline.value.stage, progress.state) ? outline.value.stage.id : null))
const hoveredLine = ref<number | null>(null)
const editorLine = ref<number | null>(null)
const needsProject = computed(() => (lesson.value?.web?.project === true || lesson.value?.http?.project === true) && !project.chosen)
const language = computed(() => lesson.value?.web?.file ?? (lesson.value?.engine === 'http' ? 'js' : lesson.value?.engine === 'sql' ? 'sql' : 'pseint'))
const sqlLab = computed(() => (lesson.value?.sql ? { base: ws.sqlBase, run: ws.sqlRun, rules: lesson.value.errorRules } : null))
const serverLab = computed(() => {
  const l = lesson.value
  if (!l?.http) return null
  return { view: ws.server, demo: l.http.demo, rules: l.errorRules, ...(l.http.db !== undefined ? { db: ws.sqlBase } : {}) }
})
const previewJs = computed(() => {
  const parts = ws.webParts
  if (!parts?.runsJs) return null
  const js = { code: parts.js, watch: topLevelNames(parts.js), storage: ws.jsStorage }
  return lesson.value?.web?.server ? { ...js, fetcher: (r: HttpRequest) => ws.pageFetch(r) } : js
})
/** Etapa 7: la página habla con su servidor (pestañas Red y Base de datos). */
const pageServer = computed(() => {
  const srv = lesson.value?.web?.server
  if (!srv) return null
  return { view: ws.server, ...(srv.db !== undefined ? { db: ws.sqlBase } : {}) }
})
const webLab = computed<WebLab | null>(() => {
  const parts = ws.webParts
  const web = lesson.value?.web
  return parts && web
    ? {
        doc: ws.previewDoc,
        css: parts.css,
        file: parts.file,
        boxSelector: web.boxSelector,
        js: previewJs.value,
        rules: lesson.value?.errorRules ?? [],
        storageScope: web.project ? 'project' : 'lesson',
        server: pageServer.value,
      }
    : null
})
/** Lecciones de JS del proyecto: si el index.html no tiene la zona del catálogo, se ofrece agregarla. */
const needsCatalogZone = computed(() => lesson.value?.web?.project === true && lesson.value.web.file === 'js' && !ws.hasCatalogZone)

// Pantalla puente: se abre sola la primera vez que se logra la lección (y luego con su botón).
const bridgeOpen = ref(false)
watch(
  () => [lesson.value?.id, lp.value?.baseDone] as const,
  ([id, done], [prevId, prevDone]) => {
    if (done && id === prevId && prevDone === false && lesson.value?.finale) bridgeOpen.value = true
  },
)

const runBlockedReason = computed(() =>
  lesson.value?.primm && lp.value?.primm.step === 'predict'
    ? lesson.value.conceptCards
      ? 'Paso 1: lee la guía, adivina qué pasará y guarda tu predicción.'
      : 'Paso 1: primero adivina qué pasará y guarda tu predicción.'
    : null,
)

/** Resaltados: línea en ejecución, error, foco de Investigar y salida bajo el cursor. */
const marks = computed<LineMark[]>(() => {
  const out: LineMark[] = []
  const e = ws.exec
  const result = ws.lastResult
  if (e && (e.status === 'paused' || e.status === 'waiting-input') && e.line) out.push({ line: e.line, tone: 'active' })
  else if (lp.value?.primm.step === 'investigate' && (result || lesson.value?.engine !== 'pseint')) {
    for (const line of new Set(result?.trace ?? [])) out.push({ line, tone: 'run' })
    for (const line of lesson.value?.primm?.investigate.focusLines ?? []) out.push({ line, tone: 'focus' })
  }
  if (hoveredLine.value) out.push({ line: hoveredLine.value, tone: 'focus' })
  if (e?.error?.line) out.push({ line: e.error.line, tone: 'error' })
  return out
})

const labTabs = computed<LabTab[]>(() => {
  if (!found.value) return []
  const { stage, lesson: l } = found.value
  return [...stage.labTabs, ...(l.robot ? (['escenario'] as const) : []), ...(l.bridge ? (['puente'] as const) : [])]
})

/** Autocompletado progresivo: solo las palabras que ya aparecen en los bloques de la lección. */
const ALWAYS = ['Algoritmo', 'FinAlgoritmo', 'Escribir']
const completions = computed(() => {
  if (lesson.value?.engine !== 'pseint') return []
  const words = new Set(ALWAYS)
  const known = new Map([...KEYWORDS_DISPLAY, 'Avanzar', 'GirarDerecha', 'GirarIzquierda'].map((k) => [normalize(k), k]))
  for (const s of lesson.value?.snippets ?? [])
    for (const w of s.code.match(/[A-Za-zÁÉÍÓÚáéíóúñÑ]+/g) ?? []) {
      const k = known.get(normalize(w))
      if (k) words.add(k)
    }
  return [...words]
})
</script>

<template>
  <div v-if="!outline" class="grid h-full place-items-center p-6 text-center">
    <div class="space-y-3">
      <p class="font-semibold">No encontramos esa lección.</p>
      <RouterLink to="/" class="text-accent underline">Volver al mapa de ruta</RouterLink>
    </div>
  </div>
  <div v-else-if="!unlocked" class="grid h-full place-items-center p-6 text-center">
    <div class="max-w-sm space-y-3">
      <Lock class="mx-auto size-8 text-muted" aria-hidden="true" />
      <p class="font-semibold">Esta lección todavía está cerrada.</p>
      <p class="text-sm text-muted">Completa el objetivo base de las lecciones anteriores para abrirla.</p>
      <RouterLink to="/" class="text-accent underline">Volver al mapa de ruta</RouterLink>
    </div>
  </div>
  <div v-else-if="!found" class="grid h-full place-items-center p-6 text-center" role="status">
    <div v-if="loadFailed" class="space-y-3">
      <p class="font-semibold">No pudimos abrir esta lección.</p>
      <p class="text-sm text-muted">Revisa tu conexión a internet y vuelve a intentarlo.</p>
      <BaseButton variant="primary" @click="load(outline.stage.id)">Intentar otra vez</BaseButton>
    </div>
    <p v-else class="font-semibold text-muted">Abriendo la lección…</p>
  </div>
  <div v-else-if="lesson && lp && needsProject" class="h-full">
    <ProjectPicker @choose="(t, n) => ws.chooseProject(t, n)" />
  </div>
  <div v-else-if="lesson && lp" class="flex h-full flex-col" :class="`stage-${found.stage.theme}`">
    <WorkspaceHeader
      :stage-label="`Etapa ${found.stage.order} · ${found.stage.tech}`"
      :lesson-title="lesson.title"
      :primm="lesson.primm ? lp.primm.step : null"
    />
    <Transition name="tc-fade" mode="out-in">
    <PredictStage
      v-if="mode === 'stage'"
      class="min-h-0 flex-1"
      :lesson="lesson"
      :stage-label="`Etapa ${found.stage.order} · ${found.stage.tech}`"
      :code="ws.editorCode"
      :tables="ws.sqlBase"
      :guide-pending="guidePending"
      :can-bypass="canBypass"
      @guide-done="ws.markGuideSeen()"
      @predict="onPredict"
      @bypass="goToEditor()"
    />
    <WorkspaceLayout v-else class="min-h-0 flex-1" :focus="focus" :focus-key="focusKey">
      <template #summary="{ back, backLabel }">
        <ResultSummary v-if="ws.exec" :lesson="lesson" :progress="lp" :feedback="ws.feedback" :next="nextLinks.next" :back-label="backLabel" @back="back()" />
      </template>
      <template #lesson="{ collapsible, collapse }">
        <MissionPanel
          :lesson="lesson"
          :progress="lp"
          :companion="lesson.web?.file === 'css' ? (ws.webParts?.html ?? null) : null"
          :collapsible="collapsible"
          :next="nextLinks.next"
          :extra="nextLinks.extra"
          :feedback="ws.feedback"
          :stuck="ws.stuckRuns"
          @hint="progress.log(lesson, { hint: true })"
          @collapse="collapse"
          @predict="onPredict"
          @skip="progress.skipPredict(lesson)"
          @investigated="onInvestigated"
        />
      </template>
      <template #editor>
        <EditorPanel
          v-model="ws.editorCode"
          v-model:level="ws.level"
          :marks="marks"
          :levels="ws.availableLevels"
          :snippets="lesson.snippets"
          :completions="completions"
          :exec="ws.exec"
          :run-blocked-reason="runBlockedReason"
          :error="ws.humanError"
          :show-hint="ws.showLayer2"
          :is-boss="lesson.kind === 'boss'"
          :language="language"
          :checking="ws.checking"
          :can-reset="ws.canReset"
          :speed-visible="lesson.skills.includes('ciclos')"
          :files="ws.editorFiles"
          :server="lesson.engine === 'http'"
          v-model:file="ws.activeFile"
          @pointer-line="editorLine = $event"
          @play="ws.play()"
          @pause="ws.pause()"
          @step="ws.stepOnce()"
          @restart="ws.restart()"
          @reset="ws.resetCode()"
          @request-hint="((ws.hintRequested = true), progress.log(lesson, { hint: true }))"
        >
          <div v-if="needsCatalogZone" class="flex flex-wrap items-center gap-2 border-b border-border bg-action/10 px-3 py-2 text-sm">
            <LayoutList class="size-4 shrink-0 text-action" aria-hidden="true" />
            <p class="min-w-0 flex-1">Tu index.html todavía no tiene la zona del catálogo (formulario + lista) que usa app.js.</p>
            <BaseButton size="sm" variant="primary" @click="ws.addCatalogZone()">Agregarla a mi index.html</BaseButton>
          </div>
          <div v-if="lesson.finale && lp.baseDone" class="flex flex-wrap items-center gap-2 border-b border-border bg-info/10 px-3 py-2 text-sm">
            <Globe class="size-4 shrink-0 text-info" aria-hidden="true" />
            <p class="min-w-0 flex-1">¿Qué vería otra persona al abrir tu proyecto?</p>
            <BaseButton size="sm" @click="bridgeOpen = true">Abrir en otro navegador</BaseButton>
          </div>
        </EditorPanel>
      </template>
      <template #result>
        <LabPanel
          :tabs="labTabs"
          :exec="ws.exec"
          :code="ws.code"
          :robot="lesson.robot ?? null"
          :web="webLab"
          :preview-blocked="runBlockedReason ? 'Guarda tu predicción en la Lección para ver la vista previa.' : null"
          :editor-line="editorLine"
          :lesson-done="lp.baseDone"
          :bubbles="bubbles"
          :show-memory="memoryVisible"
          :highlight="justPredicted"
          :server="serverLab"
          :sql="sqlLab"
          @send="ws.sendRequest($event)"
          @restart="ws.restartServer()"
          @reset-db="ws.resetServerDb()"
          @rerun="ws.play()"
          @hover-line="hoveredLine = $event"
          @submit="ws.submitInput($event)"
          @update-css="ws.code = $event"
          @storage="ws.saveStorage($event)"
        />
      </template>
    </WorkspaceLayout>
    </Transition>
    <CelebrationToast :events="ws.lastEvents" :next="nextLinks.next" :diploma-id="diplomaId" />
    <BrowserBridge
      v-if="lesson.finale && previewJs"
      v-model="bridgeOpen"
      :doc="ws.previewDoc"
      :js="previewJs"
      :project-name="project.state.name"
      :items="templateOf(project.state.template).items"
    />
  </div>
</template>
