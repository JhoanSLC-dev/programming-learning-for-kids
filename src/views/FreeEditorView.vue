<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Code, Download, FlaskConical } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BasePanel from '@/components/ui/BasePanel.vue'
import BaseTabs, { type TabItem } from '@/components/ui/BaseTabs.vue'
import AssistPalette from '@/components/workspace/AssistPalette.vue'
import CodeEditor, { type LineMark } from '@/components/workspace/CodeEditor.vue'
import ErrorLens from '@/components/workspace/ErrorLens.vue'
import JsLab from '@/components/workspace/JsLab.vue'
import LabConsole from '@/components/workspace/LabConsole.vue'
import RunControls from '@/components/workspace/RunControls.vue'
import VariableInspector from '@/components/workspace/VariableInspector.vue'
import WebPreview from '@/components/workspace/WebPreview.vue'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { download } from '@/app/download'
import { isLessonDone, isStageUnlocked } from '@/core/curriculum/mastery'
import type { Snippet } from '@/core/curriculum/schema'
import { showsMemory } from '@/core/curriculum/workspace-mode'
import { PseintRun } from '@/core/engines/pseint'
import { composeDocument, topLevelNames } from '@/core/engines/sandbox'
import { translateError } from '@/core/errors/translate'
import { slugify } from '@/core/export/project-bundle'
import { makeZip } from '@/core/export/zip'
import { loadStage } from '@/data/stages/load'
import { OUTLINE } from '@/data/stages/outline'
import { useCreationsStore } from '@/stores/creations'
import { usePreferencesStore } from '@/stores/preferences'
import { useProgressStore } from '@/stores/progress'
import { createPseintRunner, type ExecView } from '@/stores/pseint-runner'

const route = useRoute()
const creations = useCreationsStore()
const prefs = usePreferencesStore()
const progress = useProgressStore()
const creation = computed(() => creations.state.items.find((c) => c.id === route.params.id) ?? null)
const web = computed(() => creation.value?.kind === 'web')

const title = computed({
  get: () => creation.value?.title ?? '',
  set: (v) => creation.value && creations.edit(creation.value.id, { title: v.slice(0, 60) || 'Sin nombre' }),
})

// ── Archivos: cada lenguaje se abre al llegar a su etapa ──
const FILES = [
  { id: 'index.html', lang: 'html', stage: 'stage-2' },
  { id: 'styles.css', lang: 'css', stage: 'stage-3' },
  { id: 'app.js', lang: 'js', stage: 'stage-4' },
] as const
const files = computed(() => FILES.filter((f) => isStageUnlocked(OUTLINE, progress.state, f.stage, prefs.prefs.tutorMode) || f.id === 'index.html'))
const file = ref<(typeof FILES)[number]['id']>('index.html')
const fileKey = computed(() => (web.value ? file.value : 'main'))
const language = computed(() => (web.value ? FILES.find((f) => f.id === file.value)!.lang : 'pseint'))
const code = computed({
  get: () => creation.value?.files[fileKey.value] ?? '',
  set: (v) => {
    const c = creation.value
    if (!c || v === c.files[fileKey.value]) return
    creations.edit(c.id, { files: { ...c.files, [fileKey.value]: v } })
    if (!web.value) runner.restart()
  },
})

/** Bloques del asistente: los de las lecciones que ya logró en ese lenguaje. */
const snippets = shallowRef<Snippet[]>([])
watch(
  language,
  async (lang) => {
    const id = lang === 'pseint' ? 'stage-1' : FILES.find((f) => f.lang === lang)!.stage
    const stage = await loadStage(id).catch(() => null)
    if (language.value !== lang) return
    const known = stage?.lessons.filter((l, i) => i === 0 || prefs.prefs.tutorMode || isLessonDone(progress.state, l.id)) ?? []
    snippets.value = [...new Map(known.flatMap((l) => l.snippets).map((s) => [s.label, s])).values()]
  },
  { immediate: true },
)

// ── PSeInt ──
const exec = shallowRef<ExecView | null>(null)
const runner = createPseintRunner({ exec, create: () => new PseintRun(code.value, { robot: null }) })
onBeforeUnmount(runner.stop)
const hint = ref(false)
const error = computed(() => (exec.value?.error ? translateError(exec.value.error) : null))
watch(error, () => (hint.value = false))
const marks = computed<LineMark[]>(() => {
  const e = exec.value
  if (e?.error?.line) return [{ line: e.error.line, tone: 'error' }]
  return e && (e.status === 'paused' || e.status === 'waiting-input') && e.line ? [{ line: e.line, tone: 'active' }] : []
})
const memory = computed(() => !web.value && showsMemory(code.value, exec.value?.frames ?? null))

// ── Página web ──
const doc = computed(() => composeDocument(creation.value?.files['index.html'] ?? '', creation.value?.files['styles.css'] ?? ''))
const storage = ref<Record<string, string>>({})
const js = computed(() => {
  const source = creation.value?.files['app.js'] ?? ''
  return source.trim() ? { code: source, watch: topLevelNames(source), storage: storage.value } : null
})

// ── Pantalla: lado a lado o en pestañas ──
const wide = useMediaQuery('(min-width: 900px)')
type Pane = 'code' | 'result'
const pane = ref<Pane>('code')
const TABS: TabItem<Pane>[] = [{ id: 'code', label: 'Código', icon: Code }, { id: 'result', label: 'Resultado', icon: FlaskConical }]
watch(exec, (e) => {
  if (e?.status === 'done' || e?.status === 'waiting-input') pane.value = 'result'
  else if (e?.status === 'error') pane.value = 'code'
})
const editor = ref<InstanceType<typeof CodeEditor>>()

function save(): void {
  const c = creation.value
  if (!c) return
  const name = slugify(c.title)
  if (c.kind === 'pseint') return download(c.files.main ?? '', `${name}.psc`, 'text/plain')
  // composeDocument une página y estilos; el JavaScript va aparte, como en un sitio de verdad.
  const script = c.files['app.js']?.trim() ? '\n<script src="app.js"></' + 'script>\n' : ''
  const page = doc.value
  const at = page.search(/<\/body\s*>/i)
  const html = at < 0 ? page + script : page.slice(0, at) + script + page.slice(at)
  download(makeZip([{ path: 'index.html', content: html }, ...(script ? [{ path: 'app.js', content: c.files['app.js']! }] : [])]), `${name}.zip`, 'application/zip')
}
</script>

<template>
  <div v-if="!creation" class="grid h-full place-items-center p-6 text-center">
    <div class="space-y-3"><p class="font-semibold">No encontramos esa creación.</p><RouterLink to="/libre" class="text-accent underline">Ver mis creaciones</RouterLink></div>
  </div>
  <div v-else class="flex h-full flex-col" :class="web ? { html: 'stage-html', css: 'stage-css', js: 'stage-js', pseint: '' }[language] : 'stage-pseint'">
    <header class="flex items-center gap-2 border-b-2 border-stage/40 bg-surface px-3 py-2">
      <RouterLink to="/libre" class="rounded-lg p-2 text-muted hover:text-text" aria-label="Volver a mis creaciones"><ArrowLeft class="size-5" aria-hidden="true" /></RouterLink>
      <h1 class="sr-only">{{ creation.title }}</h1>
      <input v-model.lazy="title" maxlength="60" aria-label="Nombre de tu creación" class="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-lg font-extrabold hover:border-border focus:border-stage sm:max-w-sm" />
      <span class="ml-auto hidden text-sm text-muted sm:inline">Se guarda solo</span>
      <BaseButton size="sm" :icon="Download" @click="save">Descargar</BaseButton>
    </header>
    <div class="flex min-h-0 flex-1 flex-col gap-2 p-2">
      <BaseTabs v-if="!wide" v-model="pane" :tabs="TABS" label="Código o resultado" class="shrink-0" />
      <div class="grid min-h-0 flex-1 gap-2" :class="wide ? 'grid-cols-2' : ''">
        <BasePanel v-show="wide || pane === 'code'" title="Editor" :icon="Code" class="h-full min-w-0">
          <div class="flex h-full flex-col">
            <RunControls v-if="!web" class="border-b border-border px-3 py-2" :exec="exec" mode="step" :blocked-reason="null" speed-visible @play="runner.play()" @pause="runner.pause()" @step="runner.stepOnce()" @restart="runner.restart()" />
            <div v-else class="flex gap-1 border-b border-border px-2 pt-1.5" role="tablist" aria-label="Archivos">
              <button v-for="f in files" :key="f.id" role="tab" :aria-selected="file === f.id" class="rounded-t-md border border-b-0 px-2.5 py-1 font-mono text-xs" :class="file === f.id ? 'border-border bg-surface text-text' : 'border-transparent text-muted hover:text-text'" @click="file = f.id">{{ f.id }}</button>
            </div>
            <AssistPalette v-if="prefs.prefs.workMode === 'asistido' && snippets.length" :snippets="snippets" @insert="(c, sel) => editor?.insertSnippet(c, sel)" />
            <CodeEditor :key="`${creation.id}:${fileKey}`" ref="editor" v-model="code" :marks="marks" :language="language" :autocomplete="prefs.prefs.workMode === 'libre'" :font-size="prefs.prefs.editorFontSize" label="Editor de código" class="min-h-0 flex-1" />
            <ErrorLens v-if="!web" :error="error" :has-run="exec?.status === 'done'" :show-hint="hint" :is-boss="false" @request-hint="hint = true" />
          </div>
        </BasePanel>
        <BasePanel v-show="wide || pane === 'result'" title="Resultado" :icon="FlaskConical" class="h-full min-w-0">
          <div v-if="!web" class="flex h-full flex-col">
            <section v-if="memory" class="max-h-[45%] shrink-0 overflow-auto border-b border-border" aria-label="Cajas de memoria"><VariableInspector :frames="exec?.frames ?? null" /></section>
            <LabConsole class="min-h-0 flex-1" bubbles :exec="exec" @submit="runner.submitInput($event)" @rerun="runner.play()" />
          </div>
          <JsLab v-else-if="js" :doc="doc" :js="js" :blocked="null" :rules="[]" storage-scope="lesson" @storage="storage = $event" />
          <WebPreview v-else :doc="doc" :blocked="null" class="h-full" />
        </BasePanel>
      </div>
    </div>
  </div>
</template>
